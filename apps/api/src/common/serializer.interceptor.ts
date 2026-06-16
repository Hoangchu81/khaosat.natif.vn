import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class SerializerInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map(data => this.serialize(data)),
    );
  }

  private serialize(obj: any): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (typeof obj === 'bigint') {
      return obj.toString();
    }

    if (typeof obj !== 'object') {
      return obj;
    }

    // Date -> ISO string
    if (obj instanceof Date) {
      return obj.toISOString();
    }

    // Prisma Decimal (decimal.js: internal { s, e, d }) -> number
    if (
      obj.constructor?.name === 'Decimal' ||
      (typeof obj.toFixed === 'function' && 's' in obj && 'e' in obj && 'd' in obj)
    ) {
      return Number(obj.toString());
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.serialize(item));
    }

    return Object.keys(obj).reduce((acc, key) => {
      acc[key] = this.serialize(obj[key]);
      return acc;
    }, {} as any);
  }
}
