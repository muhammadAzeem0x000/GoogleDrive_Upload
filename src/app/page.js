"use client";

import { useState, useRef } from "react";

export default function Home() {
  const [files, setFiles] = useState([]);
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | authenticating | uploading | success | error
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [speed, setSpeed] = useState("");
  const [eta, setEta] = useState("");
  const [uploadedBytes, setUploadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  
  const fileInputRef = useRef(null);
  const xhrRef = useRef(null);

  // Helper: Format bytes
  const formatBytes = (bytes, decimals = 2) => {
    if (!bytes) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Drag and Drop Handlers
  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (status === "uploading" || status === "authenticating") return;
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      setFiles((prev) => [...prev, ...droppedFiles]);
      // Reset error state
      if (status === "error") setStatus("idle");
    }
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length > 0) {
      setFiles((prev) => [...prev, ...selectedFiles]);
      // Reset error state
      if (status === "error") setStatus("idle");
    }
  };

  const triggerFileSelect = () => {
    if (status === "uploading" || status === "authenticating") return;
    fileInputRef.current.click();
  };

  const cancelUpload = () => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      setStatus("idle");
      setProgress(0);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (files.length === 0) {
      setErrorMessage("Please select files to upload.");
      setStatus("error");
      return;
    }
    if (!pin) {
      setErrorMessage("Security PIN is required.");
      setStatus("error");
      return;
    }

    try {
      setStatus("authenticating");
      setProgress(0);
      setErrorMessage("");

      const totalSize = files.reduce((acc, f) => acc + f.size, 0);
      let totalUploadedBeforeCurrent = 0;
      const startTime = Date.now();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setCurrentFileIndex(i);
        setStatus(i === 0 ? "authenticating" : "uploading");

        // 1. Get Resumable Upload Session URL from our backend API
        const metaResponse = await fetch("/api/upload", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: file.name,
            mimeType: file.type || "application/octet-stream",
            size: file.size,
            pin: pin,
          }),
        });

        if (!metaResponse.ok) {
          const errData = await metaResponse.json();
          throw new Error(errData.error || `Authentication failed for ${file.name}`);
        }

        const { uploadUrl } = await metaResponse.json();
        if (!uploadUrl) {
          throw new Error(`Failed to retrieve upload session URL for ${file.name}`);
        }

        // 2. Start the direct client-side PUT request to Google's server
        setStatus("uploading");
        
        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhrRef.current = xhr;
          
          xhr.open("PUT", uploadUrl, true);
          
          // Set the Content-Range header indicating the range of the upload
          // Google requires this header for resumable uploads
          xhr.setRequestHeader("Content-Range", `bytes 0-${file.size - 1}/${file.size}`);
          
          // Track progress
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
              const currentTotalLoaded = totalUploadedBeforeCurrent + event.loaded;
              const percent = Math.round((currentTotalLoaded / totalSize) * 100);
              setProgress(percent);
              setUploadedBytes(currentTotalLoaded);
              setTotalBytes(totalSize);

              // Calculate upload speed & ETA
              const elapsed = (Date.now() - startTime) / 1000; // in seconds
              if (elapsed > 0) {
                const speedBytesPerSec = currentTotalLoaded / elapsed;
                
                // Format speed
                let speedText = "";
                if (speedBytesPerSec > 1024 * 1024) {
                  speedText = (speedBytesPerSec / (1024 * 1024)).toFixed(1) + " MB/s";
                } else if (speedBytesPerSec > 1024) {
                  speedText = (speedBytesPerSec / 1024).toFixed(0) + " KB/s";
                } else {
                  speedText = speedBytesPerSec.toFixed(0) + " B/s";
                }
                setSpeed(speedText);

                // Format ETA
                const remainingBytes = totalSize - currentTotalLoaded;
                const etaSeconds = speedBytesPerSec > 0 ? remainingBytes / speedBytesPerSec : 0;
                if (etaSeconds > 60) {
                  const mins = Math.floor(etaSeconds / 60);
                  const secs = Math.round(etaSeconds % 60);
                  setEta(`${mins}m ${secs}s remaining`);
                } else {
                  setEta(`${Math.round(etaSeconds)}s remaining`);
                }
              }
            }
          };

          // Handle complete/load
          xhr.onload = () => {
            if (xhr.status === 200 || xhr.status === 201) {
              totalUploadedBeforeCurrent += file.size;
              resolve();
            } else {
              console.error("Google Upload Status Error Code:", xhr.status, xhr.statusText);
              reject(new Error(`Google server error (${xhr.status}): ${xhr.statusText || "Upload failed"}`));
            }
          };

          // Handle connection error
          xhr.onerror = () => {
            reject(new Error("Network error: Direct connection to Google servers failed."));
          };
          
          xhr.onabort = () => {
            reject(new Error("Upload cancelled"));
          };

          // Send the raw file binary directly to Google
          xhr.send(file);
        });
      }

      setStatus("success");
      setProgress(100);

    } catch (err) {
      console.error("Upload process exception:", err);
      if (err.message !== "Upload cancelled") {
        setErrorMessage(err.message || "An unexpected error occurred.");
        setStatus("error");
      }
    }
  };

  const handleReset = () => {
    setFiles([]);
    setCurrentFileIndex(0);
    setProgress(0);
    setStatus("idle");
    setErrorMessage("");
    setSpeed("");
    setEta("");
    setUploadedBytes(0);
    setTotalBytes(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-slate-950 text-slate-100 overflow-hidden font-sans px-4 py-8">
      {/* Dynamic Background Glow Blobs */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-blue-600 rounded-full filter blur-[100px] opacity-20 animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-500 rounded-full filter blur-[100px] opacity-20 animate-pulse pointer-events-none"></div>

      <div className="relative w-full max-w-md bg-slate-900/70 border border-slate-800/80 backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl transition-all duration-300">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-2xl mb-4 shadow-lg shadow-blue-500/5">
            <svg className="w-7 h-7 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Drive Direct</h1>
          <p className="text-slate-400 mt-2 text-sm sm:text-base">Upload large files directly to Google Drive</p>
        </div>

        {/* Success State */}
        {status === "success" && (
          <div className="text-center py-6 animate-fade-in">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full mb-6">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Upload Completed!</h2>
            <p className="text-slate-400 text-sm max-w-xs mx-auto mb-6">
              Your {files.length === 1 ? "file" : `${files.length} files`} have been uploaded directly to Google Drive.
            </p>
            <button
              onClick={handleReset}
              className="w-full inline-flex justify-center items-center px-6 py-3 border border-slate-700 hover:border-slate-600 bg-slate-800 hover:bg-slate-700/80 text-white font-medium rounded-xl transition-all duration-200 shadow-md cursor-pointer"
            >
              Upload Another File
            </button>
          </div>
        )}

        {/* Active Upload/Auth State */}
        {(status === "authenticating" || status === "uploading") && (
          <div className="space-y-6 py-4">
            <div className="bg-slate-950/40 border border-slate-800/50 rounded-2xl p-4 flex items-center space-x-4">
              <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{files[currentFileIndex]?.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  File {currentFileIndex + 1} of {files.length} ({formatBytes(files[currentFileIndex]?.size)})
                </p>
              </div>
            </div>

            {/* Progress Display */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span className="font-medium">
                  {status === "authenticating" ? "Authenticating with Google..." : "Uploading..."}
                </span>
                <span className="font-bold text-white">{progress}%</span>
              </div>
              
              {/* Progress Bar Container */}
              <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700/30">
                <div
                  className={`h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-300 ease-out ${
                    status === "authenticating" ? "w-1/12 animate-pulse" : ""
                  }`}
                  style={status === "uploading" ? { width: `${progress}%` } : {}}
                ></div>
              </div>

              {/* Upload Metrics */}
              {status === "uploading" && (
                <div className="grid grid-cols-2 gap-4 mt-4 pt-2 text-xs text-slate-400 border-t border-slate-800/40">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Speed</p>
                    <p className="text-sm font-bold text-white mt-0.5">{speed || "--"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Time Remaining</p>
                    <p className="text-sm font-bold text-white mt-0.5">{eta || "--"}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Transferred</p>
                    <p className="text-sm font-bold text-slate-200 mt-0.5">
                      {formatBytes(uploadedBytes)} of {formatBytes(totalBytes)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Cancel Button */}
            <button
              type="button"
              onClick={cancelUpload}
              className="w-full inline-flex justify-center items-center px-4 py-2.5 border border-red-500/20 hover:border-red-500/30 bg-red-950/20 hover:bg-red-950/40 text-red-400 font-medium text-sm rounded-xl transition-all duration-200 cursor-pointer"
            >
              Cancel Upload
            </button>
          </div>
        )}

        {/* Form: Idle and Error States */}
        {(status === "idle" || status === "error") && (
          <form onSubmit={handleUploadSubmit} className="space-y-6">
            
            {/* Error Message */}
            {status === "error" && errorMessage && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-start space-x-3 text-red-400 animate-shake">
                <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-red-500">Upload Failed</p>
                  <p className="text-sm font-medium leading-5 mt-0.5 break-words">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* File Picker Zone */}
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={triggerFileSelect}
              className={`relative border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all duration-200 ${
                files.length > 0
                  ? "border-blue-500/50 bg-blue-950/10 shadow-inner"
                  : "border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/50"
              }`}
            >
              <input
                type="file"
                multiple
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
              />

              {!files.length ? (
                <div className="space-y-3">
                  <div className="inline-flex p-3 bg-slate-800/50 text-slate-400 rounded-2xl border border-slate-700/20">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">Tap to upload files</p>
                    <p className="text-xs text-slate-500 mt-1">Or drag & drop files here</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {files.map((f, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl">
                        <div className="flex items-center space-x-3 min-w-0">
                          <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg flex-shrink-0">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div className="text-left min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{f.name}</p>
                            <p className="text-xs text-slate-400">{formatBytes(f.size)}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFiles(files.filter((_, i) => i !== idx));
                          }}
                          className="p-2 text-slate-500 hover:text-red-400 transition-colors flex-shrink-0"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <p className="text-xs font-medium text-slate-400">
                      {files.length} file{files.length !== 1 && 's'} selected
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReset();
                      }}
                      className="text-xs font-semibold text-red-400 hover:text-red-300 transition-colors"
                    >
                      Clear all
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* PIN Input */}
            <div className="space-y-2">
              <label htmlFor="pin-input" className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Security PIN
              </label>
              <div className="relative">
                <input
                  id="pin-input"
                  type={showPin ? "text" : "password"}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter upload PIN"
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 outline-none transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors focus:outline-none"
                >
                  {showPin ? (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full inline-flex justify-center items-center px-6 py-3 border.border-transparent bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={files.length === 0 || !pin}
            >
              Upload directly to Drive
            </button>
          </form>
        )}
      </div>

      {/* Footer Links */}
      <div className="absolute bottom-6 w-full text-center text-xs text-slate-500 space-x-6 z-10 font-medium">
        <a href="/privacy" className="hover:text-slate-300 transition-colors">Privacy Policy</a>
        <a href="/terms" className="hover:text-slate-300 transition-colors">Terms of Service</a>
      </div>
    </div>
  );
}
