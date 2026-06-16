import { IsArray, IsEnum, ArrayMinSize } from 'class-validator';
import { NeedType } from '@khaosat/shared';

export class UpdateNeedsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Vui lòng chọn ít nhất 1 nhóm nhu cầu.' })
  @IsEnum(NeedType, { each: true })
  needs!: NeedType[];
}
