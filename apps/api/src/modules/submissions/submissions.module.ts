import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { SubmissionsService } from './submissions.service';
import { SubmissionsController } from './submissions.controller';
import { PublicSurveyController } from './public-survey.controller';
import { SurveyTokenGuard } from './survey-token.guard';
import { RateSupportService } from './rate-support.service';

@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET })],
  providers: [SubmissionsService, RateSupportService, SurveyTokenGuard],
  controllers: [SubmissionsController, PublicSurveyController],
  exports: [SubmissionsService],
})
export class SubmissionsModule {}
