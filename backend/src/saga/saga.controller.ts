import { Body, Controller, Get, HttpCode, NotFoundException, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsObject, IsOptional, IsString, Matches, Max, Min, ValidateIf } from 'class-validator';
import { AuthGuard, CurrentUser, Roles } from '../auth/auth.guard';
import { UserRow } from '../database/database.service';
import { SagaService } from './saga.service';

class StartDto { @IsOptional() @IsBoolean() restart?: boolean; }
/** Câu cá ở bước 1: `fresh` = lượt câu đầu của một lần nghe kể chuyện mới */
class FishDto { @IsOptional() @IsBoolean() fresh?: boolean; }
/** Câu hỏi trong video / bài đọc của bước 1 (09/12/2026): mã câu và mã lựa chọn em bấm */
class StoryCheckDto {
  @IsString() @Matches(/^[a-z0-9-]{1,30}$/) check: string;
  @IsString() @Matches(/^[a-z0-9-]{1,30}$/) choice: string;
}
/** Xem xong câu chuyện bằng video hay đọc từng trang */
class StoryDoneDto { @IsIn(['video', 'read']) mode: 'video' | 'read'; }
/** Học thẻ kiến thức: mã lựa chọn em điền vào chỗ trống */
class SealDto {
  @IsOptional() @Matches(/^[a-z0-9-]{1,30}$/) answer?: string;
  /** Bắt lỗi Rồng Con: vị trí câu em cho là sai */
  @IsOptional() @IsInt() @Min(0) @Max(3) line?: number;
}
/** Thách đấu: bạn em muốn thách (trống = Rồng Con), hoặc lời thách em nhận */
class DuelDto {
  @IsOptional() @IsInt() @Min(1) opponent?: number;
  @IsOptional() @IsInt() @Min(1) duel?: number;
}
/** Trang bị khung ảnh đại diện / danh hiệu / ảnh nhân vật / cờ hiệu (null = bỏ trang bị) */
class EquipDto {
  @IsOptional() @ValidateIf((_o, v) => v !== null) @IsString() @Matches(/^[a-z0-9-]{2,40}$/) frame?: string | null;
  @IsOptional() @ValidateIf((_o, v) => v !== null) @IsString() @Matches(/^[a-z0-9-]{2,40}$/) title?: string | null;
  @IsOptional() @ValidateIf((_o, v) => v !== null) @IsString() @Matches(/^[a-z0-9-]{2,40}$/) avatar?: string | null;
  @IsOptional() @ValidateIf((_o, v) => v !== null) @IsString() @Matches(/^[a-z0-9-]{2,40}$/) flag?: string | null;
}
/** Đổi vàng lấy khung ảnh, logo cờ hiệu, danh hiệu hoặc ảnh đại diện nhân vật trong Cửa hàng */
class BuyCosmeticDto {
  @IsIn(['frame', 'flag', 'title', 'avatar']) kind: 'frame' | 'flag' | 'title' | 'avatar';
  @IsString() @Matches(/^[a-z0-9-]{2,40}$/) code: string;
}
/** Mua hoặc kích hoạt Sách lược hỗ trợ học tập (Study Booster) */
class BoosterCodeDto {
  @IsString() @Matches(/^[a-z0-9-]{2,40}$/) code: string;
}
class ActionDto {
  /** Mã do trình duyệt sinh cho mỗi lệnh: gửi lặp cùng mã nhận lại kết quả cũ */
  @IsString() @Matches(/^[A-Za-z0-9_-]{8,64}$/) action_id: string;
  /** Số thứ tự của trạng thái mà lệnh này dựa vào */
  @Type(() => Number) @IsInt() @Min(0) seq: number;
  @IsObject() action: Record<string, any>;
}
/** Ghi nhận hoàn thành một chương trong Chiến dịch 2D Top-Down (12 chương & Sổ Tay Sử Việt) */
class TopDownCompleteDto {
  @Type(() => Number) @IsInt() @Min(1) @Max(12) chapter: number;
  @Type(() => Number) @IsInt() @Min(1) @Max(3) stars: number;
  @Type(() => Number) @IsInt() @Min(0) @Max(100000) score: number;
  @IsBoolean() tactic_ok: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) stage_id?: number;
}

/**
 * /api/saga – Hành trình Đông A của trang học sinh: bản đồ ba cuộc kháng chiến, 13 chặng (nghe kể chuyện có câu hỏi và xếp diễn biến, học thẻ và quiz tổng, trận đánh, kết quả), thách đấu
 * giữa các bạn cùng lớp và thẻ nhân vật. Chỉ dành cho học sinh: mục Hành trình Đông A của quản trị tổng và giáo viên đã xóa theo yêu cầu ngày 16/11/2026;
 * phần khám phá 3D, Câu hỏi ôn tập và Tư liệu đã xóa theo yêu cầu ngày 04/12/2026.
 * Đường dẫn tĩnh khai báo trước đường dẫn có :id.
 */
@Controller('saga')
@UseGuards(AuthGuard)
export class SagaController {
  constructor(private readonly saga: SagaService) {}

  // ------------------------------------------------------------------ học sinh
  @Get('home') @Roles('student') home(@CurrentUser() user: UserRow) { return this.saga.home(user); }
  @Get('campaigns/:no') @Roles('student') campaign(@CurrentUser() user: UserRow, @Param('no', ParseIntPipe) no: number) { return this.saga.campaign(user, no); }

  /** Khung ảnh đại diện, cờ hiệu và danh hiệu nhận từ hòm báu / Cửa hàng */
  @Get('cosmetics') @Roles('student') cosmetics(@CurrentUser() user: UserRow) { return this.saga.cosmetics(user); }
  @Post('cosmetics/equip') @Roles('student') @HttpCode(200) equip(@CurrentUser() user: UserRow, @Body() body: EquipDto) { return this.saga.equip(user, body); }
  @Post('cosmetics/buy') @Roles('student') @HttpCode(200) buyCosmetic(@CurrentUser() user: UserRow, @Body() body: BuyCosmeticDto) { return this.saga.buyCosmetic(user, body.kind, body.code); }
  /** Sách lược hỗ trợ học tập (Khiên cơ hội thứ hai, Đồng hồ cát +1 phút ở quiz tổng, x2 KN 15 phút, Cuộn sử gợi mở) */
  @Get('boosters') @Roles('student') boosters(@CurrentUser() user: UserRow) { return this.saga.boosters(user); }
  @Post('boosters/buy') @Roles('student') @HttpCode(200) buyBooster(@CurrentUser() user: UserRow, @Body() body: BoosterCodeDto) { return this.saga.buyBooster(user, body.code); }
  @Post('boosters/activate') @Roles('student') @HttpCode(200) activateBooster(@CurrentUser() user: UserRow, @Body() body: BoosterCodeDto) { return this.saga.activateBooster(user, body.code); }
  /** Mở hòm báu trên bản đồ (17/11/2026) */
  @Post('chests/:key/open') @Roles('student') @HttpCode(200) openChest(@CurrentUser() user: UserRow, @Param('key') key: string) { return this.saga.openChest(user, key); }
  @Get('stages/:id') @Roles('student') stage(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.stageDetail(user, id); }
  @Get('stages/:id/lesson') @Roles('student') lesson(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.lesson(user, id); }
  /** Học một thẻ kiến thức (bước 2): máy chủ chấm chữ em điền, hoặc câu em chỉ ra khi bắt lỗi Rồng Con */
  @Post('stages/:id/lore/:card') @Roles('student') @HttpCode(200)
  collectLore(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Param('card') card: string, @Body() body: SealDto) {
    if (!/^[a-z0-9-]{1,30}$/.test(card)) throw new NotFoundException('Không tìm thấy thẻ kiến thức');
    return this.saga.collectLore(user, id, card, body.answer, body.line);
  }
  @Post('stages/:id/lesson/complete') @Roles('student') @HttpCode(200) lessonDone(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.completeLesson(user, id); }
  /** Bước 1: câu cá 3 lượt, mỗi lượt máy chủ trao một gợi ý khác nhau dùng khi làm quiz tổng của chặng (30/11/2026) */
  @Post('stages/:id/fish') @Roles('student') @HttpCode(200)
  fish(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: FishDto) { return this.saga.fish(user, id, Boolean(body.fresh)); }
  /** Bước 1 (09/12/2026): câu hỏi xen giữa video / bài đọc và sao "đã xem xong" */
  @Post('stages/:id/story/check') @Roles('student') @HttpCode(200)
  storyCheck(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StoryCheckDto) { return this.saga.storyCheck(user, id, body.check, body.choice); }
  @Post('stages/:id/story/done') @Roles('student') @HttpCode(200)
  storyDone(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StoryDoneDto) { return this.saga.storyDone(user, id, body.mode); }
  /** Bước 2: quiz tổng 15 phút sau khi học thẻ (09/12/2026) */
  @Post('stages/:id/practice') @Roles('student') @HttpCode(200)
  practice(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StartDto) { return this.saga.start(user, id, 'practice', Boolean(body.restart)); }
  /** Bước 3: Xếp diễn biến (09/12/2026) */
  @Post('stages/:id/timeline') @Roles('student') @HttpCode(200)
  timeline(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StartDto) { return this.saga.start(user, id, 'timeline', Boolean(body.restart)); }
  @Post('stages/:id/battle') @Roles('student') @HttpCode(200)
  battle(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StartDto) { return this.saga.start(user, id, 'battle', Boolean(body.restart)); }
  @Get('stages/:id/summary') @Roles('student') summary(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.summary(user, id); }
  /** Lời nhận xét của Tiểu Tướng về kết quả chặng (12/12/2026): mô hình AI viết từ số liệu của trang kết quả, chưa bật mô hình thì ghép theo luật */
  @Post('stages/:id/analysis') @Roles('student') @HttpCode(200) analysis(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.analysis(user, id); }

  @Get('sessions/:id') @Roles('student') session(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.session(user, id); }
  @Post('sessions/:id/actions') @Roles('student') @HttpCode(200)
  act(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: ActionDto) { return this.saga.act(user, id, body); }

  /** Thách đấu giữa các bạn cùng lớp (04/12/2026); trả lời câu hỏi của ván qua sessions/:id/actions */
  @Get('duels') @Roles('student') duels(@CurrentUser() user: UserRow) { return this.saga.duels(user); }
  @Post('duels') @Roles('student') @HttpCode(200) startDuel(@CurrentUser() user: UserRow, @Body() body: DuelDto) { return this.saga.startDuel(user, body); }

  @Get('cards') @Roles('student') cards(@CurrentUser() user: UserRow) { return this.saga.cards(user); }
  /** Tiến trình 12 trận của bước Vào trận đánh, sổ tay lịch sử và cấp (Lính mới → Đại tướng toàn thắng) */
  @Get('topdown') @Roles('student') topDown(@CurrentUser() user: UserRow) { return this.saga.topDownProgress(user); }
  @Post('topdown/complete') @Roles('student') @HttpCode(200)
  completeTopDown(@CurrentUser() user: UserRow, @Body() body: TopDownCompleteDto) { return this.saga.completeTopDown(user, body); }
}
