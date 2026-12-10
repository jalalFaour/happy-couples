export function cloudinaryUrl(url, width) {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && /\/upload\//.test(url)) {
    const w = width ? `w_${width},` : '';
    return url.replace(/\/upload\/(v\d+\/)?/, `/upload/${w}f_auto,q_auto,c_fill/`);
  }
  return url;
}

export function srcset(url, widths = [320, 480, 640, 960]) {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com')) return `${url} 1x`;
  return widths.map((w) => `${cloudinaryUrl(url, w)} ${w}w`).join(', ');
}

export function latestSrc(url, width = 640) {
  return cloudinaryUrl(url, width) || url;
}
