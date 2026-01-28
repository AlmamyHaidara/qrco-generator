export interface QRCodeLog {
    data: string;
    scannedAt: any;
    status: 'valid' | 'invalid';
  }