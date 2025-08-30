'use client';

import { useState, useRef, useCallback } from 'react';

interface FrameSettings {
  aspectRatio: string;
  orientation: 'landscape' | 'portrait';
  color: 'white' | 'black';
}

export default function PhotoFramer() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [frameSettings, setFrameSettings] = useState<FrameSettings>({
    aspectRatio: '16:9',
    orientation: 'landscape',
    color: 'white'
  });
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const aspectRatios = [
    { label: '16:9', value: '16:9' },
    { label: '4:3', value: '4:3' },
    { label: '1:1', value: '1:1' },
    { label: '3:2', value: '3:2' },
    { label: '9:16', value: '9:16' }
  ];

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  }, []);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const generateFramedMedia = useCallback(() => {
    if (!selectedFile || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Calculate frame dimensions based on aspect ratio
    const [widthRatio, heightRatio] = frameSettings.aspectRatio.split(':').map(Number);
    let frameWidth, frameHeight;
    
    if (frameSettings.orientation === 'landscape') {
      frameWidth = 800;
      frameHeight = (frameWidth * heightRatio) / widthRatio;
    } else {
      frameHeight = 800;
      frameWidth = (frameHeight * widthRatio) / heightRatio;
    }

    canvas.width = frameWidth;
    canvas.height = frameHeight;

    // Fill background with frame color
    ctx.fillStyle = frameSettings.color;
    ctx.fillRect(0, 0, frameWidth, frameHeight);

    const drawMedia = (mediaElement: HTMLImageElement | HTMLVideoElement) => {
      // Calculate centered position and size
      const padding = 40; // Frame padding
      const availableWidth = frameWidth - (padding * 2);
      const availableHeight = frameHeight - (padding * 2);
      
      const mediaAspect = 'videoWidth' in mediaElement && 'videoHeight' in mediaElement 
        ? (mediaElement as HTMLVideoElement).videoWidth / (mediaElement as HTMLVideoElement).videoHeight
        : (mediaElement as HTMLImageElement).width / (mediaElement as HTMLImageElement).height;
      const availableAspect = availableWidth / availableHeight;
      
      let drawWidth, drawHeight;
      if (mediaAspect > availableAspect) {
        drawWidth = availableWidth;
        drawHeight = availableWidth / mediaAspect;
      } else {
        drawHeight = availableHeight;
        drawWidth = availableHeight * mediaAspect;
      }
      
      const x = (frameWidth - drawWidth) / 2;
      const y = (frameHeight - drawHeight) / 2;
      
      ctx.drawImage(mediaElement, x, y, drawWidth, drawHeight);
    };

    // Load and draw media
    if (selectedFile.type.startsWith('image/')) {
      const img = new Image();
      img.onload = () => drawMedia(img);
      img.src = previewUrl;
    } else if (selectedFile.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.onloadedmetadata = () => {
        video.currentTime = 0.1; // Capture frame at 0.1 seconds
      };
      video.onseeked = () => {
        drawMedia(video);
      };
      video.src = previewUrl;
      video.load();
    }
  }, [selectedFile, frameSettings, previewUrl]);

  const downloadFramedMedia = useCallback(() => {
    if (!canvasRef.current || !selectedFile) return;
    
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    
    if (selectedFile.type.startsWith('image/')) {
      // For images, download the canvas as PNG
      const fileName = selectedFile.name.replace(/\.[^/.]+$/, '') + '_framed.png';
      link.download = fileName;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } else if (selectedFile.type.startsWith('video/')) {
      // For videos, download the frame as PNG (video processing would require additional libraries)
      const fileName = selectedFile.name.replace(/\.[^/.]+$/, '') + '_framed_thumbnail.png';
      link.download = fileName;
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      // Note: Full video processing would require FFmpeg.js or similar
      console.log('Note: Video frame downloaded. For full video processing, additional libraries would be needed.');
    }
  }, [selectedFile]);

  return (
    <div className="h-screen bg-black overflow-hidden flex flex-col">
      {/* Ultra minimal header - iOS style */}
      <div className="flex justify-between items-center px-6 py-4 bg-black/95 backdrop-blur-xl border-b border-white/10">
        <div className="w-16"></div>
        <h1 className="text-white font-medium text-lg tracking-wide">Frame</h1>
        <button 
          onClick={downloadFramedMedia}
          disabled={!selectedFile}
          className="text-blue-500 font-medium text-lg disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
        >
          Save
        </button>
      </div>

      <div className="flex-1 flex flex-col">
        {/* Main preview area */}
        <div className="flex-1 relative flex items-center justify-center p-6">
          {!selectedFile ? (
            /* Upload state */
            <div 
              className="w-full max-w-sm aspect-square bg-gray-900/50 border-2 border-dashed border-gray-700 rounded-3xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 hover:border-gray-600 hover:bg-gray-900/70 active:scale-95"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <p className="text-white/90 text-lg font-medium mb-2">Add Photo or Video</p>
              <p className="text-white/50 text-sm">Tap to select from gallery</p>
            </div>
          ) : (
            /* Preview with media */
            <div className="w-full max-w-sm flex flex-col items-center space-y-4">
              {/* Framed preview - main focus */}
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-64 rounded-2xl shadow-2xl"
                />
                {/* Subtle overlay to show it's the result */}
                <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>

              {/* Small original preview */}
              <div className="opacity-60">
                <p className="text-white/50 text-xs text-center mb-1">Original</p>
                {selectedFile?.type.startsWith('image/') ? (
                  <img
                    src={previewUrl}
                    alt="Original"
                    className="w-20 h-20 object-cover rounded-xl"
                  />
                ) : (
                  <video
                    src={previewUrl}
                    className="w-20 h-20 object-cover rounded-xl"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom controls - Instagram Stories style */}
        <div className="bg-black/95 backdrop-blur-xl border-t border-white/10 px-6 py-4 space-y-4">
          {/* Aspect ratio selector */}
          <div className="flex justify-center space-x-2">
            {aspectRatios.map(ratio => (
              <button
                key={ratio.value}
                onClick={() => setFrameSettings(prev => ({ ...prev, aspectRatio: ratio.value }))}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  frameSettings.aspectRatio === ratio.value
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                {ratio.label}
              </button>
            ))}
          </div>

          {/* Quick toggles row */}
          <div className="flex justify-center space-x-6">
            {/* Orientation toggle */}
            <button
              onClick={() => setFrameSettings(prev => ({ 
                ...prev, 
                orientation: prev.orientation === 'landscape' ? 'portrait' : 'landscape' 
              }))}
              className="flex flex-col items-center space-y-1 text-white/70 hover:text-white transition-colors"
            >
              <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center">
                {frameSettings.orientation === 'landscape' ? (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V4z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 3a1 1 0 011-1h10a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V3z" />
                  </svg>
                )}
              </div>
              <span className="text-xs">
                {frameSettings.orientation === 'landscape' ? 'Landscape' : 'Portrait'}
              </span>
            </button>

            {/* Color toggle */}
            <button
              onClick={() => setFrameSettings(prev => ({ 
                ...prev, 
                color: prev.color === 'white' ? 'black' : 'white' 
              }))}
              className="flex flex-col items-center space-y-1 text-white/70 hover:text-white transition-colors"
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                frameSettings.color === 'white' 
                  ? 'bg-white border-white' 
                  : 'bg-black border-white/30'
              }`}>
                <div className={`w-3 h-3 rounded-full ${
                  frameSettings.color === 'white' ? 'bg-black' : 'bg-white'
                }`} />
              </div>
              <span className="text-xs capitalize">{frameSettings.color}</span>
            </button>

            {/* Generate button */}
            {selectedFile && (
              <button
                onClick={generateFramedMedia}
                className="flex flex-col items-center space-y-1 text-blue-500 hover:text-blue-400 transition-colors"
              >
                <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-xs">Generate</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}