import {
  IsEnum, IsOptional, IsString, IsNumber, IsArray, Min,
} from 'class-validator';
import { TaskType } from '@khaosat/shared';

export class UpsertInnovationTaskDto {
  @IsEnum(TaskType)
  taskType!: TaskType;

  @IsString()
  taskName!: string;

  @IsString()
  taskSummary!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  taskOutputs?: string[];

  @IsOptional()
  @IsString()
  taskOutputsDetail?: string;

  @IsString()
  taskImpact!: string;

  @IsNumber()
  @Min(0)
  taskTotalCost!: number;

  @IsNumber()
  @Min(0)
  taskSelfFund!: number;

  @IsNumber()
  @Min(0)
  taskFundRequest!: number;
}
