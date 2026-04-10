const pendingScripts = new Map();

export const loadExternalScript = (src) => {
  if (typeof document === 'undefined') {
    return Promise.resolve(false);
  }

  // Check if already successfully loaded
  const existingScript = document.querySelector(`script[src="${src}"]`);
  if (existingScript?.dataset.loaded === 'true') {
    console.log('[loadExternalScript] Script already loaded:', src);
    return Promise.resolve(true);
  }

  // If there's a pending promise for this src, return it
  if (pendingScripts.has(src)) {
    console.log('[loadExternalScript] Returning pending promise for:', src);
    return pendingScripts.get(src);
  }

  // If script exists but not loaded, just remove it and recreate
  if (existingScript) {
    console.log('[loadExternalScript] Removing existing script to reload:', src);
    existingScript.remove();
  }

  const promise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;

    const handleLoad = () => {
      console.log('[loadExternalScript] Script loaded successfully:', src);
      script.dataset.loaded = 'true';
      pendingScripts.delete(src);
      resolve(true);
    };

    const handleError = () => {
      console.error('[loadExternalScript] Script failed to load:', src);
      pendingScripts.delete(src);
      reject(new Error(`Failed to load script: ${src}`));
    };

    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });

    document.head.appendChild(script);
    console.log('[loadExternalScript] Added script to head:', src);
  });

  pendingScripts.set(src, promise);
  return promise;
};
