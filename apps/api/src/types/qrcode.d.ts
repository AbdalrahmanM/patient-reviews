declare module 'qrcode' {
  interface QrOptions {
    readonly errorCorrectionLevel: 'M';
    readonly margin: number;
    readonly width: number;
  }

  interface SvgOptions extends QrOptions {
    readonly type: 'svg';
  }

  interface PngOptions extends QrOptions {
    readonly type: 'png';
  }

  interface QrCodeApi {
    toBuffer(text: string, options: PngOptions): Promise<Buffer>;
    toString(text: string, options: SvgOptions): Promise<string>;
  }

  const qrCode: QrCodeApi;
  export default qrCode;
}
