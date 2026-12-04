/**
 * Cấu hình AI Tutor (Sprint 9, HK.AD.057–058, 064): mô hình, khóa API, tham số sinh, prompt hệ thống, phạm vi trả lời, từ cấm, hạn mức.
 * Khóa API mã hóa AES-256-GCM trong CSDL và không bao giờ trả về giao diện (chỉ 4 ký tự cuối); biến môi trường AI_* ưu tiên hơn cấu hình ở trang quản trị.
 */
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { config } from '../config';
import { DatabaseService, UserRow } from '../database/database.service';
import { decryptSecret, encryptSecret } from './ai-text';
import { DEFAULT_CHAT_MODEL, LlmConfig } from './llm.client';

export interface AiSettings {
  school_id?: number | null;
  use_system_model?: boolean;
  provider: 'none' | 'anthropic' | 'openai';
  base_url: string | null; chat_model: string | null; embed_model: string | null; api_key_enc: string | null;
  temperature: number; max_tokens: number; top_k: number; min_score: number;
  system_prompt: string; refusal_message: string; banned_terms: string[]; index_kinds: string[];
  daily_per_user: number; daily_per_school: number; price_in: number; price_out: number;
  last_index_at: string | null; last_index_ms: number | null; last_index_error: string | null;
}

export const INDEX_KINDS = ['campaign', 'place', 'figure', 'event', 'battle', 'source', 'term', 'lesson'] as const;
const COLUMNS = 'use_system_model, provider, base_url, chat_model, embed_model, api_key_enc, temperature::float8 AS temperature, max_tokens, top_k, min_score::float8 AS min_score, system_prompt, refusal_message, banned_terms, index_kinds, daily_per_user, daily_per_school, price_in::float8 AS price_in, price_out::float8 AS price_out, last_index_at, last_index_ms, last_index_error';

@Injectable()
export class AiSettingsService {
  private readonly logger = new Logger('AiSettings');
  private cache: { at: number; row: AiSettings } | null = null;

  constructor(private readonly db: DatabaseService) {}

  invalidate(): void { this.cache = null; this.db.forget('ai-settings'); }

  async get(): Promise<AiSettings> {
    if (!this.db.inWorkspace && this.cache && Date.now() - this.cache.at < 3000) return this.cache.row;
    if (!this.db.ready) {
      const fallback: AiSettings = {
        provider: 'none',
        base_url: null,
        chat_model: null,
        embed_model: null,
        api_key_enc: null,
        temperature: 0.3,
        max_tokens: 700,
        top_k: 5,
        min_score: 0.25,
        system_prompt: 'Bạn là "Tiểu Tướng", trợ lý học lịch sử thời Trần (ba lần kháng chiến chống Nguyên – Mông 1258, 1285, 1287–1288) cho học sinh THCS. Chỉ trả lời dựa trên các đoạn TƯ LIỆU được cung cấp; không tự bịa số liệu, ngày tháng hay tên người. Nếu tư liệu không đủ để trả lời, hãy nói rõ là chưa có trong tư liệu và gợi ý em hỏi giáo viên. Viết tiếng Việt, câu ngắn gọn, thân thiện, dễ hiểu với học sinh 12–15 tuổi; gạch đầu dòng khi liệt kê. Khi dùng ý của một đoạn tư liệu, ghi số của đoạn đó trong ngoặc vuông, ví dụ [1]. Từ chối lịch sự mọi câu hỏi ngoài phạm vi lịch sử thời Trần hoặc không phù hợp lứa tuổi.',
        refusal_message: 'Tiểu Tướng chỉ trả lời các câu hỏi về lịch sử thời Trần và ba lần kháng chiến chống Nguyên – Mông có trong tư liệu của lớp học. Em thử hỏi về một nhân vật, trận đánh hoặc sự kiện cụ thể nhé!',
        banned_terms: [],
        index_kinds: ['campaign', 'place', 'figure', 'event', 'battle', 'source', 'term', 'lesson'],
        daily_per_user: 50,
        daily_per_school: 1000,
        price_in: 0,
        price_out: 0,
        last_index_at: null,
        last_index_ms: null,
        last_index_error: null,
      };
      if (!this.db.inWorkspace) this.cache = { at: Date.now(), row: fallback };
      return fallback;
    }
    return this.db.remember('ai-settings', () => this.load());
  }

  private async load(): Promise<AiSettings> {
    const row = (await this.db.query<AiSettings>(`SELECT ${COLUMNS},school_id FROM hk_ai_settings WHERE id=1 AND (school_id IS NULL OR (school_id=$1 AND is_customized)) ORDER BY school_id NULLS LAST LIMIT 1`, [this.db.workspaceSchoolId]))[0];
    if (this.db.inWorkspace && this.db.workspaceSchoolId && row && row.school_id === null) {
      const own = (await this.db.query<Pick<AiSettings,'last_index_at'|'last_index_ms'|'last_index_error'>>('SELECT last_index_at,last_index_ms,last_index_error FROM hk_ai_settings WHERE school_id=$1 AND id=1',[this.db.workspaceSchoolId]))[0];
      if (own) Object.assign(row,own);
    }
    if (!this.db.inWorkspace && row) this.cache = { at: Date.now(), row };
    return row;
  }

  /** Cấu hình dùng thật: biến môi trường (nếu có) thay cho cấu hình lưu; null khi chưa có mô hình hoặc chưa có khóa */
  async llm(): Promise<LlmConfig | null> {
    let s = await this.get();
    const inherited = !this.db.inWorkspace || s.school_id === null || s.use_system_model;
    if (this.db.inWorkspace && s.school_id !== null && s.use_system_model) s = (await this.db.query<AiSettings>(`SELECT ${COLUMNS},school_id FROM hk_ai_settings WHERE school_id IS NULL AND id=1`))[0];
    const provider = (inherited && (config.aiProvider === 'anthropic' || config.aiProvider === 'openai') ? config.aiProvider : s.provider) as AiSettings['provider'];
    if (provider === 'none') return null;
    const key = (inherited ? config.aiApiKey : '') || decryptSecret(s.api_key_enc, config.authSecret);
    if (!key) { if (s.api_key_enc) this.logger.warn('Không giải mã được khóa API đã lưu (AUTH_SECRET_KEY đã đổi?); hãy nhập lại khóa ở trang quản trị'); return null; }
    return {
      provider, apiKey: key, baseUrl: (inherited ? config.aiBaseUrl : '') || s.base_url || '',
      chatModel: (inherited ? config.aiChatModel : '') || s.chat_model || DEFAULT_CHAT_MODEL[provider],
      embedModel: provider === 'openai' ? (inherited ? config.aiEmbedModel : '') || s.embed_model || null : null,
    };
  }

  async publicView() {
    const s = await this.get();
    const inherited = !this.db.inWorkspace || s.school_id === null || s.use_system_model;
    const envKey = Boolean(config.aiApiKey) && inherited;
    const llm = await this.llm();
    const key = llm?.apiKey ?? decryptSecret(s.api_key_enc, config.authSecret);
    const { api_key_enc: _enc, ...rest } = s;
    return {
      ...rest,
      provider_effective: llm?.provider ?? 'none',
      has_key: Boolean(key), key_hint: key && !(this.db.inWorkspace && inherited) ? `••••${key.slice(-4)}` : null, key_source: envKey ? 'env' : key ? 'db' : 'none', key_unreadable: Boolean(s.api_key_enc) && !key,
      env_overrides: inherited ? [config.aiProvider && 'AI_PROVIDER', config.aiApiKey && 'AI_API_KEY', config.aiBaseUrl && 'AI_BASE_URL', config.aiChatModel && 'AI_CHAT_MODEL', config.aiEmbedModel && 'AI_EMBED_MODEL'].filter(Boolean) : [],
      mode: llm ? 'llm' : 'extractive', embeddings: Boolean(llm?.embedModel),
      default_chat_model: { anthropic: DEFAULT_CHAT_MODEL.anthropic, openai: DEFAULT_CHAT_MODEL.openai },
    };
  }

  async update(user: UserRow, body: Record<string, any>) {
    const cur = await this.get();
    const text = (k: string, max: number, label: string): string | null => {
      if (body[k] === undefined) return (cur as unknown as Record<string, string | null>)[k];
      const v = String(body[k] ?? '').trim();
      if (v.length > max) throw new BadRequestException(`${label} tối đa ${max} ký tự`);
      return v || null;
    };
    const num = (k: string, min: number, max: number, label: string, int = false): number => {
      if (body[k] === undefined) return (cur as unknown as Record<string, number>)[k];
      const v = Number(body[k]);
      if (!Number.isFinite(v) || v < min || v > max || (int && !Number.isInteger(v))) throw new BadRequestException(`${label}: ${int ? 'số nguyên' : 'số'} từ ${min} đến ${max}`);
      return v;
    };
    const provider = body.provider === undefined ? cur.provider : String(body.provider);
    if (!['none', 'anthropic', 'openai'].includes(provider)) throw new BadRequestException('Nhà cung cấp là none (tra cứu), anthropic hoặc openai (API tương thích)');
    const base = text('base_url', 300, 'Địa chỉ API');
    if (base && !/^https?:\/\/[^\s]+$/.test(base)) throw new BadRequestException('Địa chỉ API phải bắt đầu bằng https:// (hoặc http:// khi chạy nội bộ)');
    if (this.db.inWorkspace && base) {
      const url = new URL(base);
      if (url.protocol !== 'https:' || url.username || url.password || url.port || !['api.openai.com','api.anthropic.com'].includes(url.hostname)) {
        throw new BadRequestException('Cấu hình riêng của trường chỉ dùng HTTPS của api.openai.com hoặc api.anthropic.com');
      }
    }
    let keyEnc = this.db.inWorkspace && cur.school_id === null ? null : cur.api_key_enc;
    if (body.api_key !== undefined) {
      const k = String(body.api_key ?? '').trim();
      if (!k) keyEnc = null;
      else if (k.length < 8 || k.length > 300 || /\s/.test(k)) throw new BadRequestException('Khóa API không hợp lệ (8–300 ký tự, không có khoảng trắng)');
      else keyEnc = encryptSecret(k, config.authSecret);
    }
    const system = body.system_prompt === undefined ? cur.system_prompt : String(body.system_prompt).trim();
    if (system.length < 20 || system.length > 4000) throw new BadRequestException('Prompt hệ thống từ 20 đến 4000 ký tự');
    const refusal = body.refusal_message === undefined ? cur.refusal_message : String(body.refusal_message).trim();
    if (refusal.length < 5 || refusal.length > 600) throw new BadRequestException('Thông báo từ chối từ 5 đến 600 ký tự');
    let banned = cur.banned_terms;
    if (body.banned_terms !== undefined) {
      const list = Array.isArray(body.banned_terms) ? body.banned_terms : String(body.banned_terms).split(/[\n,]+/);
      banned = [...new Set(list.map((t: unknown) => String(t).trim()).filter(Boolean))] as string[];
      if (banned.length > 100 || banned.some((t) => t.length > 40)) throw new BadRequestException('Tối đa 100 từ cấm, mỗi từ không quá 40 ký tự');
    }
    let kinds = cur.index_kinds;
    if (body.index_kinds !== undefined) {
      kinds = Array.isArray(body.index_kinds) ? body.index_kinds.map(String) : [];
      if (kinds.some((k) => !(INDEX_KINDS as readonly string[]).includes(k))) throw new BadRequestException(`Nguồn tri thức thuộc: ${INDEX_KINDS.join(', ')}`);
    }
    await this.db.query(
      `UPDATE hk_ai_settings SET provider = $1, base_url = $2, chat_model = $3, embed_model = $4, api_key_enc = $5, temperature = $6, max_tokens = $7, top_k = $8, min_score = $9,
              system_prompt = $10, refusal_message = $11, banned_terms = $12, index_kinds = $13, daily_per_user = $14, daily_per_school = $15, updated_by = $16, price_in = $17, price_out = $18, is_customized=true,use_system_model=$20, updated_at = now() WHERE id = 1 AND school_id IS NOT DISTINCT FROM $19`,
      [provider, base, text('chat_model', 100, 'Mô hình trả lời'), text('embed_model', 100, 'Mô hình nhúng'), keyEnc, num('temperature', 0, 1, 'Nhiệt độ'), num('max_tokens', 100, 4000, 'Giới hạn token', true),
        num('top_k', 1, 12, 'Số đoạn truy xuất', true), num('min_score', 0, 1, 'Ngưỡng liên quan'), system, refusal, banned, kinds,
        num('daily_per_user', 1, 500, 'Số câu hỏi mỗi người mỗi ngày', true), num('daily_per_school', 1, 100000, 'Số câu hỏi mỗi trường mỗi ngày', true), user.id,
        num('price_in', 0, 1000, 'Giá token đầu vào (USD cho 1 triệu token)'), num('price_out', 0, 1000, 'Giá token đầu ra (USD cho 1 triệu token)'), this.db.workspaceSchoolId,
        ['provider','base_url','chat_model','embed_model','api_key'].some(k=>body[k]!==undefined) ? false : (cur.use_system_model ?? true)]);
    this.invalidate();
    return this.publicView();
  }
}
