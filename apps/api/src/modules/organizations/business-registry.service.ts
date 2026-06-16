import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface BusinessRegistryResult {
  taxCode: string;
  orgName: string;
  addressDetail: string | null;
  provinceCode: string | null;
  source: 'registry' | 'local_db' | 'not_found';
}

/**
 * Interface tra cứu MST từ Cổng ĐKDN Quốc gia.
 * - Môi trường dev/test: trả mock data.
 * - Production: gọi https://api.dangkykinhdoanh.gov.vn (khi có API key).
 */
@Injectable()
export class BusinessRegistryService {
  private readonly logger = new Logger(BusinessRegistryService.name);

  constructor(private config: ConfigService) {}

  async lookup(taxCode: string): Promise<BusinessRegistryResult | null> {
    const apiKey = this.config.get<string>('BUSINESS_REGISTRY_API_KEY');
    const apiUrl = this.config.get<string>('BUSINESS_REGISTRY_API_URL');

    if (apiKey && apiUrl) {
      return this.lookupFromRegistry(taxCode, apiUrl, apiKey);
    }

    this.logger.warn(`BUSINESS_REGISTRY_API_KEY not set — using mock for taxCode=${taxCode}`);
    return this.mockLookup(taxCode);
  }

  private async lookupFromRegistry(
    taxCode: string,
    apiUrl: string,
    apiKey: string,
  ): Promise<BusinessRegistryResult | null> {
    try {
      const url = `${apiUrl}/api/v1/enterprises/${taxCode}`;
      const res = await fetch(url, {
        headers: { 'X-API-Key': apiKey, Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const data = await res.json() as {
        taxCode: string;
        name: string;
        address: string;
        province: string;
      };
      return {
        taxCode: data.taxCode,
        orgName: data.name,
        addressDetail: data.address ?? null,
        provinceCode: this.mapProvinceCode(data.province),
        source: 'registry',
      };
    } catch (err) {
      this.logger.error(`Registry lookup failed for ${taxCode}`, err);
      return null;
    }
  }

  /** Mock: trả về dữ liệu mẫu để test khi chưa có API key */
  private mockLookup(taxCode: string): BusinessRegistryResult | null {
    const MOCK_DATA: Record<string, BusinessRegistryResult> = {
      '0123456789': {
        taxCode: '0123456789',
        orgName: 'Công ty TNHH Công nghệ ABC',
        addressDetail: 'Số 1 Đại Cồ Việt, Hai Bà Trưng',
        provinceCode: 'HANOI',
        source: 'registry',
      },
      '0987654321': {
        taxCode: '0987654321',
        orgName: 'Công ty CP Đổi mới XYZ',
        addressDetail: '123 Lê Lợi, Quận 1',
        provinceCode: 'HCMC',
        source: 'registry',
      },
    };
    return MOCK_DATA[taxCode] ?? null;
  }

  /** Ánh xạ tên tỉnh/thành từ API registry → code catalog */
  private mapProvinceCode(provinceName: string | undefined): string | null {
    if (!provinceName) return null;
    const map: Record<string, string> = {
      'Hà Nội': 'HANOI', 'TP. Hồ Chí Minh': 'HCMC', 'Thành phố Hồ Chí Minh': 'HCMC',
      'Hải Phòng': 'HAIPHONG', 'Đà Nẵng': 'DANANG', 'Cần Thơ': 'CANTHO', 'Huế': 'HUE',
      'Quảng Ninh': 'QUANGNINH', 'Thanh Hóa': 'THANHHOA', 'Nghệ An': 'NGHEAN',
    };
    return map[provinceName] ?? null;
  }
}
