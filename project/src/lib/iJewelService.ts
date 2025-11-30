export interface IJewelConfig {
  apiKey?: string;
  driveUrl?: string;
  viewerVersion?: string;
}

export interface IJewelModel {
  id: string;
  name: string;
  driveUrl: string;
  embedCode: string;
  uploadedAt: string;
}

export interface IJewelMaterialConfig {
  metalType: string;
  metalColor: string;
  metalFinish?: string;
  stoneConfigs?: Array<{
    stoneType: string;
    color: string;
    position: string;
  }>;
}

const DEFAULT_CONFIG: IJewelConfig = {
  viewerVersion: '0.3.20',
  driveUrl: 'https://drive.ijewel3d.com'
};

class IJewelService {
  private config: IJewelConfig;
  private scriptLoaded: boolean = false;
  private scriptLoadPromise: Promise<void> | null = null;

  constructor(config: Partial<IJewelConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  async loadViewerScript(): Promise<void> {
    if (this.scriptLoaded) {
      return Promise.resolve();
    }

    if (this.scriptLoadPromise) {
      return this.scriptLoadPromise;
    }

    this.scriptLoadPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector(
        `script[src*="ijewel3d.com"]`
      );

      if (existingScript) {
        this.scriptLoaded = true;
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://releases.ijewel3d.com/libs/mini-viewer/${this.config.viewerVersion}/bundle.iife.js`;
      script.async = true;

      script.onload = () => {
        this.scriptLoaded = true;
        resolve();
      };

      script.onerror = () => {
        this.scriptLoadPromise = null;
        reject(new Error('Failed to load iJewel viewer script'));
      };

      document.head.appendChild(script);
    });

    return this.scriptLoadPromise;
  }

  generateEmbedCode(modelId: string, options?: {
    width?: string;
    height?: string;
    showLogo?: boolean;
    showCard?: boolean;
  }): string {
    const width = options?.width || '100%';
    const height = options?.height || '600px';
    const params = new URLSearchParams();

    if (options?.showLogo !== undefined) {
      params.set('showLogo', String(options.showLogo));
    }
    if (options?.showCard !== undefined) {
      params.set('showCard', String(options.showCard));
    }

    const url = `${this.config.driveUrl}/drive/files/${modelId}/embedded${params.toString() ? '?' + params.toString() : ''}`;

    return `<iframe src="${url}" width="${width}" height="${height}" frameborder="0" allowfullscreen></iframe>`;
  }

  generateViewerUrl(modelId: string, embedded: boolean = false): string {
    if (embedded) {
      return `${this.config.driveUrl}/drive/files/${modelId}/embedded`;
    }
    return `${this.config.driveUrl}/drive/files/${modelId}`;
  }

  generateShareableLink(modelId: string): string {
    return this.generateViewerUrl(modelId, false);
  }

  async initializeViewer(
    container: HTMLElement,
    modelUrl: string,
    options?: {
      showLogo?: boolean;
      showCard?: boolean;
      cameraPosition?: { x: number; y: number; z: number };
      materials?: IJewelMaterialConfig;
    }
  ): Promise<any> {
    await this.loadViewerScript();

    if (!(window as any).ijewelViewer) {
      throw new Error('iJewel viewer not available');
    }

    const project = {
      modelUrl,
      basePath: modelUrl.substring(0, modelUrl.lastIndexOf('/') + 1)
    };

    const viewerOptions = {
      showLogo: options?.showLogo ?? false,
      showCard: options?.showCard ?? true,
      cameraPosition: options?.cameraPosition
    };

    const viewer = new (window as any).ijewelViewer.Viewer(
      container,
      project,
      viewerOptions
    );

    if (options?.materials && viewer.setMaterials) {
      viewer.setMaterials(options.materials);
    }

    return viewer;
  }

  async uploadModelToDrive(
    file: File,
    metadata?: {
      name?: string;
      description?: string;
      tags?: string[];
    }
  ): Promise<IJewelModel> {
    throw new Error(
      'Direct upload requires server-side implementation. Please use iJewel Drive web interface to upload models and then sync the model ID.'
    );
  }

  isViewerAvailable(): boolean {
    return this.scriptLoaded && !!(window as any).ijewelViewer;
  }

  getConfig(): IJewelConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<IJewelConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

export const iJewelService = new IJewelService();

export default iJewelService;
