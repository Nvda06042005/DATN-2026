import { Body, Controller, Get, HttpCode, NotFoundException, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsObject, IsOptional, IsString, Matches, Max, Min, ValidateIf } from 'class-validator';
import { AuthGuard, CurrentUser, Roles } from '../auth/auth.guard';
import { UserRow } from '../database/database.service';
import { SagaService, WORLD_LOOK } from './saga.service';

class StartDto {
  @IsOptional() @IsBoolean() restart?: boolean;
  /** Lớp em đang học (thế giới khối: vào phòng chung của lớp này); máy chủ kiểm tra em có thuộc lớp không */
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) class_id?: number;
}
/** Câu cá ở bước Quân lệnh: `fresh` = lượt câu đầu của một lần nhận lệnh mới */
class FishDto { @IsOptional() @IsBoolean() fresh?: boolean; }
/** Khắc ấn thẻ Binh thư: mã lựa chọn em điền vào chỗ trống */
class SealDto {
  @IsOptional() @Matches(/^[a-z0-9-]{1,30}$/) answer?: string;
  /** Bắt lỗi Rồng Con: vị trí câu em cho là sai */
  @IsOptional() @IsInt() @Min(0) @Max(3) line?: number;
}
/** Thứ tự sự kiện em xếp cho trang Sổ sử Đông A */
class BookDto { @IsArray() @ArrayMaxSize(8) @IsString({ each: true }) @Matches(/^[a-z0-9_]{1,24}$/, { each: true }) order: string[]; }
/** Tự tạo nhân vật trong thế giới khối (21/11/2026) */
class WorldLookDto {
  @IsIn([...WORLD_LOOK.gender]) gender: 'nam' | 'nu';
  @IsIn([...WORLD_LOOK.robe]) robe: string;
  @IsIn([...WORLD_LOOK.hat]) hat: string;
  @IsIn([...WORLD_LOOK.skin]) skin: string;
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
 * /api/saga – Hành trình Đông A của trang học sinh: bản đồ ba cuộc kháng chiến, 13 chặng (học ngắn, luyện tập, nhập vai khám phá, trận đánh), ôn tập,
 * thẻ nhân vật và kho tư liệu. Chỉ dành cho học sinh: mục Hành trình Đông A của quản trị tổng và giáo viên đã xóa theo yêu cầu ngày 16/11/2026.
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
  /** Sách lược hỗ trợ học tập (Khiên cơ hội thứ hai, Đồng hồ cát +30s, x2 KN 15 phút, Cuộn sử gợi mở, Bùa giữ chuỗi đúng) */
  @Get('boosters') @Roles('student') boosters(@CurrentUser() user: UserRow) { return this.saga.boosters(user); }
  @Post('boosters/buy') @Roles('student') @HttpCode(200) buyBooster(@CurrentUser() user: UserRow, @Body() body: BoosterCodeDto) { return this.saga.buyBooster(user, body.code); }
  @Post('boosters/activate') @Roles('student') @HttpCode(200) activateBooster(@CurrentUser() user: UserRow, @Body() body: BoosterCodeDto) { return this.saga.activateBooster(user, body.code); }
  /** Mở hòm báu trên bản đồ (17/11/2026) */
  @Post('chests/:key/open') @Roles('student') @HttpCode(200) openChest(@CurrentUser() user: UserRow, @Param('key') key: string) { return this.saga.openChest(user, key); }
  @Get('stages/:id') @Roles('student') stage(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.stageDetail(user, id); }
  @Get('stages/:id/lesson') @Roles('student') lesson(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.lesson(user, id); }
  /** Khắc ấn một thẻ Binh thư (bước 2): máy chủ chấm chữ em điền, hoặc câu em chỉ ra khi bắt lỗi Rồng Con */
  @Post('stages/:id/lore/:card') @Roles('student') @HttpCode(200)
  collectLore(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Param('card') card: string, @Body() body: SealDto) {
    if (!/^[a-z0-9-]{1,30}$/.test(card)) throw new NotFoundException('Không tìm thấy thẻ Binh thư');
    return this.saga.collectLore(user, id, card, body.answer, body.line);
  }
  @Post('stages/:id/lesson/complete') @Roles('student') @HttpCode(200) lessonDone(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.completeLesson(user, id); }
  /** Bước 1 · Quân lệnh: câu cá 3 lượt, mỗi lượt máy chủ trao một gợi ý khác nhau dùng trong Hội đồng quân sự của chặng (30/11/2026) */
  @Post('stages/:id/fish') @Roles('student') @HttpCode(200)
  fish(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: FishDto) { return this.saga.fish(user, id, Boolean(body.fresh)); }
  @Post('stages/:id/practice') @Roles('student') @HttpCode(200)
  practice(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StartDto) { return this.saga.start(user, id, 'practice', Boolean(body.restart)); }
  @Post('stages/:id/explore') @Roles('student') @HttpCode(200)
  explore(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StartDto) { return this.saga.start(user, id, 'explore', Boolean(body.restart), { classId: body.class_id }); }
  /** Nhân vật của em trong thế giới khối: xem / lưu lựa chọn */
  @Get('world/look') @Roles('student') worldLook(@CurrentUser() user: UserRow) { return this.saga.worldLook(user); }
  @Post('world/look') @Roles('student') @HttpCode(200) setWorldLook(@CurrentUser() user: UserRow, @Body() body: WorldLookDto) { return this.saga.setWorldLook(user, body); }
  /** Sổ sử Đông A: sắp xếp sự kiện sau mỗi cuộc kháng chiến */
  @Get('world/book') @Roles('student') worldBook(@CurrentUser() user: UserRow) { return this.saga.worldBook(user); }
  @Post('world/book/:no') @Roles('student') @HttpCode(200) submitBook(@CurrentUser() user: UserRow, @Param('no', ParseIntPipe) no: number, @Body() body: BookDto) { return this.saga.submitBook(user, no, body.order); }
  @Post('stages/:id/battle') @Roles('student') @HttpCode(200)
  battle(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: StartDto) { return this.saga.start(user, id, 'battle', Boolean(body.restart)); }
  @Get('stages/:id/summary') @Roles('student') summary(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.summary(user, id); }

  @Get('sessions/:id') @Roles('student') session(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.saga.session(user, id); }
  @Post('sessions/:id/actions') @Roles('student') @HttpCode(200)
  act(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: ActionDto) { return this.saga.act(user, id, body); }

  @Get('review') @Roles('student') review(@CurrentUser() user: UserRow) { return this.saga.review(user); }
  @Post('review/start') @Roles('student') @HttpCode(200) startReview(@CurrentUser() user: UserRow, @Body() body: StartDto) { return this.saga.startReview(user, Boolean(body.restart)); }

  @Get('cards') @Roles('student') cards(@CurrentUser() user: UserRow) { return this.saga.cards(user); }
  @Get('archive') @Roles('student') archive(@CurrentUser() user: UserRow) { return this.saga.archive(user); }
  /** Tiến trình 12 chương Chiến dịch 2D Top-Down, Sổ Tay Sử Việt và quân hàm (thăng tới Đại vương Thượng Quốc Công) */
  @Get('topdown') @Roles('student') topDown(@CurrentUser() user: UserRow) { return this.saga.topDownProgress(user); }
  @Post('topdown/complete') @Roles('student') @HttpCode(200)
  completeTopDown(@CurrentUser() user: UserRow, @Body() body: TopDownCompleteDto) { return this.saga.completeTopDown(user, body); }
}
