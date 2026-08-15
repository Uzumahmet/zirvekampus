'use client';

import React, { useState, useRef } from 'react';
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  Scissors,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Sliders,
  Sparkles,
  Check,
  X,
  Loader2,
  RefreshCcw,
  Sun,
  Contrast as ContrastIcon,
  Palette,
} from 'lucide-react';

interface ImageStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageSrc: string;
  onSave: (processedBlob: Blob) => Promise<void>;
}

// Preset Aspect Ratios
const ASPECT_PRESETS = [
  { label: 'Serbest', value: undefined },
  { label: '1:1 Kare', value: 1 },
  { label: '16:9 Sinema', value: 16 / 9 },
  { label: '4:3 Klasik', value: 4 / 3 },
  { label: '3:2 Fotoğraf', value: 3 / 2 },
  { label: '9:16 Hikaye', value: 9 / 16 },
];

// Preset Color Filters
const FILTER_PRESETS = [
  { name: 'Orijinal', b: 100, c: 100, s: 100, blur: 0, sepia: 0, gray: 0 },
  { name: 'Siyah-Beyaz', b: 105, c: 120, s: 0, blur: 0, sepia: 0, gray: 100 },
  { name: 'Vintage 70s', b: 100, c: 90, s: 85, blur: 0, sepia: 40, gray: 0 },
  { name: 'Sıcak Güneş', b: 110, c: 105, s: 130, blur: 0, sepia: 20, gray: 0 },
  { name: 'Soğuk Sinematik', b: 95, c: 115, s: 110, blur: 0, sepia: 0, gray: 0 },
  { name: 'Cyberpunk', b: 110, c: 130, s: 160, blur: 0, sepia: 0, gray: 0 },
  { name: 'Yüksek Kontrast', b: 100, c: 150, s: 120, blur: 0, sepia: 0, gray: 0 },
];

export default function ImageStudioModal({
  isOpen,
  onClose,
  imageSrc,
  onSave,
}: ImageStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'crop' | 'filters' | 'adjust'>('crop');
  
  // Safe display source to prevent CORS blank image issue
  const [displaySrc, setDisplaySrc] = useState<string>(imageSrc || '');
  const [isImgLoading, setIsImgLoading] = useState<boolean>(true);

  // Crop States
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
  const [selectedAspect, setSelectedAspect] = useState<number | undefined>(undefined);
  
  // Transform & Adjust States
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);

  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(100);
  const [blur, setBlur] = useState<number>(0);
  const [sepia, setSepia] = useState<number>(0);
  const [grayscale, setGrayscale] = useState<number>(0);

  const [isSaving, setIsSaving] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Safely prepare image source whenever modal opens or imageSrc changes
  React.useEffect(() => {
    if (!imageSrc) return;
    setIsImgLoading(true);
    let isMounted = true;

    if (imageSrc.startsWith('data:') || imageSrc.startsWith('blob:')) {
      setDisplaySrc(imageSrc);
      setIsImgLoading(false);
      return;
    }

    fetch(imageSrc, { mode: 'cors' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (isMounted) {
          const localBlobUrl = URL.createObjectURL(blob);
          setDisplaySrc(localBlobUrl);
        }
      })
      .catch(() => {
        if (isMounted) setDisplaySrc(imageSrc);
      })
      .finally(() => {
        if (isMounted) setIsImgLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [imageSrc]);

  if (!isOpen) return null;

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setIsImgLoading(false);
    const { width, height } = e.currentTarget;
    if (selectedAspect) {
      const initialCrop = centerCrop(
        makeAspectCrop(
          { unit: '%', width: 90 },
          selectedAspect,
          width,
          height
        ),
        width,
        height
      );
      setCrop(initialCrop);
    }
  };

  const handleAspectChange = (aspect?: number) => {
    setSelectedAspect(aspect);
    if (imgRef.current && aspect) {
      const { width, height } = imgRef.current;
      setCrop(
        centerCrop(
          makeAspectCrop({ unit: '%', width: 90 }, aspect, width, height),
          width,
          height
        )
      );
    } else {
      setCrop(undefined);
    }
  };

  const applyPresetFilter = (preset: typeof FILTER_PRESETS[0]) => {
    setBrightness(preset.b);
    setContrast(preset.c);
    setSaturation(preset.s);
    setBlur(preset.blur);
    setSepia(preset.sepia);
    setGrayscale(preset.gray);
  };

  const handleResetAll = () => {
    setCrop(undefined);
    setCompletedCrop(null);
    setSelectedAspect(undefined);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    applyPresetFilter(FILTER_PRESETS[0]);
  };

  const handleSaveStudioChanges = async () => {
    if (!imgRef.current) return;
    setIsSaving(true);
    try {
      const img = imgRef.current;
      const naturalWidth = img.naturalWidth;
      const naturalHeight = img.naturalHeight;
      const displayedWidth = img.width;
      const displayedHeight = img.height;

      // Scale factors for accurate cropping
      const scaleX = displayedWidth ? naturalWidth / displayedWidth : 1;
      const scaleY = displayedHeight ? naturalHeight / displayedHeight : 1;

      const cropX = completedCrop ? completedCrop.x * scaleX : 0;
      const cropY = completedCrop ? completedCrop.y * scaleY : 0;
      const cropW = completedCrop ? completedCrop.width * scaleX : naturalWidth;
      const cropH = completedCrop ? completedCrop.height * scaleY : naturalHeight;

      const canvas = document.createElement('canvas');
      canvas.width = cropW;
      canvas.height = cropH;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Canvas 2D context error');

      // Apply CSS Filters directly to canvas drawing context
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blur}px) sepia(${sepia}%) grayscale(${grayscale}%)`;

      ctx.save();
      ctx.translate(cropW / 2, cropH / 2);
      if (rotation) ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

      ctx.drawImage(
        img,
        cropX,
        cropY,
        cropW,
        cropH,
        -cropW / 2,
        -cropH / 2,
        cropW,
        cropH
      );
      ctx.restore();

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Boş tuval'))),
          'image/jpeg',
          0.92
        );
      });

      await onSave(blob);
      onClose();
    } catch (err) {
      console.error('Fotoğraf işleme hatası:', err);
      alert('Fotoğraf kaydedilirken bir hata oluştu.');
    } finally {
      setIsSaving(false);
    }
  };

  const imageFilterCss = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blur}px) sepia(${sepia}%) grayscale(${grayscale}%)`;
  const imageTransformCss = `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`;

  return (
    <div data-studio="true" className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 image-studio-modal">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-4xl h-[90vh] max-h-[800px] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        
        {/* TOP HEADER */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Fotoğraf Stüdyosu & Kırpıcı</h3>
              <p className="text-xs text-slate-400">Görselinizi akıcı bir şekilde kırpın, döndürün ve renk filtreleri uygulayın</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetAll}
              className="px-3 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              Sıfırla
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* WORKSPACE MAIN BODY */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          
          {/* IMAGE CANVASES & CROP PREVIEW AREA */}
          <div className="flex-1 bg-slate-950 p-6 flex items-center justify-center overflow-auto relative select-none">
            <div className="relative max-w-full max-h-full flex items-center justify-center min-h-[300px] min-w-[300px]">
              {isImgLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/80 rounded-2xl z-10">
                  <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                  <span className="text-xs text-slate-400 font-medium">Stüdyo Görseli Hazırlanıyor...</span>
                </div>
              )}
              <ReactCrop
                crop={crop}
                onChange={(c) => setCrop(c)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={selectedAspect}
                disabled={activeTab !== 'crop'}
                className="max-w-full max-h-[550px]"
              >
                <img
                  ref={imgRef}
                  src={displaySrc || imageSrc}
                  alt="Studio Preview"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  onLoad={handleImageLoad}
                  onError={() => setIsImgLoading(false)}
                  style={{
                    filter: imageFilterCss,
                    transform: imageTransformCss,
                    maxHeight: '520px',
                    objectFit: 'contain',
                    userSelect: 'none',
                    WebkitUserDrag: 'none',
                  } as React.CSSProperties}
                />
              </ReactCrop>
            </div>
          </div>

          {/* SIDEBAR TOOLBOX PANEL */}
          <div className="w-full lg:w-80 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col">
            
            {/* TOOL TABS */}
            <div className="grid grid-cols-3 p-2 bg-slate-950/40 border-b border-slate-800 gap-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('crop')}
                className={`py-2 px-3 rounded-xl font-medium flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'crop'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Scissors className="w-4 h-4" />
                Kırp & Açı
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('filters')}
                className={`py-2 px-3 rounded-xl font-medium flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'filters'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Palette className="w-4 h-4" />
                Filtreler
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('adjust')}
                className={`py-2 px-3 rounded-xl font-medium flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'adjust'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Sliders className="w-4 h-4" />
                Ayarlar
              </button>
            </div>

            {/* TAB CONTENT */}
            <div className="flex-1 p-5 overflow-y-auto space-y-6">
              
              {/* TAB 1: CROP & TRANSFORM */}
              {activeTab === 'crop' && (
                <div className="space-y-6 animate-in fade-in duration-150">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-2.5">En-Boy Oranı Şablonları</label>
                    <div className="grid grid-cols-2 gap-2">
                      {ASPECT_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleAspectChange(preset.value)}
                          className={`py-2 px-3 rounded-xl text-xs font-medium border text-left transition-all ${
                            selectedAspect === preset.value
                              ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                              : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-4">
                    <label className="text-xs font-semibold text-slate-300 block mb-2.5">Döndürme & Yansıtma</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setRotation((r) => (r + 90) % 360)}
                        className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 text-xs font-medium flex flex-col items-center gap-1 transition-colors"
                      >
                        <RotateCw className="w-4 h-4 text-blue-400" />
                        <span>90° Döndür</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFlipH(!flipH)}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition-colors ${
                          flipH ? 'bg-blue-600/20 border-blue-500 text-blue-300' : 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        <FlipHorizontal className="w-4 h-4 text-amber-400" />
                        <span>Yatay Aynala</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFlipV(!flipV)}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition-colors ${
                          flipV ? 'bg-blue-600/20 border-blue-500 text-blue-300' : 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        <FlipVertical className="w-4 h-4 text-purple-400" />
                        <span>Dikey Aynala</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: FILTERS */}
              {activeTab === 'filters' && (
                <div className="space-y-3 animate-in fade-in duration-150">
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Renk Filtreleri</label>
                  <div className="grid grid-cols-1 gap-2">
                    {FILTER_PRESETS.map((p) => {
                      const isActive =
                        brightness === p.b &&
                        contrast === p.c &&
                        saturation === p.s &&
                        sepia === p.sepia &&
                        grayscale === p.gray;
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => applyPresetFilter(p)}
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-medium border flex items-center justify-between transition-all ${
                            isActive
                              ? 'bg-blue-600 border-blue-500 text-white shadow-lg'
                              : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span>{p.name}</span>
                          {isActive && <Check className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: FINE ADJUSTMENTS */}
              {activeTab === 'adjust' && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-300 flex items-center gap-1">
                        <Sun className="w-3.5 h-3.5 text-amber-400" /> Parlaklık
                      </span>
                      <span className="font-mono text-slate-400">{brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="150"
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-blue-500 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-300 flex items-center gap-1">
                        <ContrastIcon className="w-3.5 h-3.5 text-purple-400" /> Kontrast
                      </span>
                      <span className="font-mono text-slate-400">{contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="180"
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full accent-blue-500 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-300 flex items-center gap-1">
                        <Palette className="w-3.5 h-3.5 text-pink-400" /> Doygunluk
                      </span>
                      <span className="font-mono text-slate-400">{saturation}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="200"
                      value={saturation}
                      onChange={(e) => setSaturation(Number(e.target.value))}
                      className="w-full accent-blue-500 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-300">Bulanıklık (Blur)</span>
                      <span className="font-mono text-slate-400">{blur}px</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      value={blur}
                      onChange={(e) => setBlur(Number(e.target.value))}
                      className="w-full accent-blue-500 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* ACTION FOOTER */}
            <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-semibold transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleSaveStudioChanges}
                disabled={isSaving}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Uygula & Kaydet</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
