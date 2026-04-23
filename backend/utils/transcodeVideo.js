const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

function resolveFfmpegBinary() {
  if (process.env.FFMPEG_PATH && String(process.env.FFMPEG_PATH).trim()) {
    return String(process.env.FFMPEG_PATH).trim();
  }
  try {
    return require('ffmpeg-static');
  } catch {
    return 'ffmpeg';
  }
}

function transcodeToBrowserMp4(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-i',
      inputPath,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      '-f',
      'mp4',
      outputPath,
    ];
    const ff = spawn(resolveFfmpegBinary(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let errBuf = '';
    ff.stderr?.on('data', (d) => {
      errBuf += d.toString();
    });
    ff.on('error', (err) => reject(err));
    ff.on('close', (code) => {
      if (code === 0 && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited ${code}: ${errBuf.slice(-400)}`));
      }
    });
  });
}

/**
 * If ffmpeg works: produces `{ finalPath, filename }` as `.mp4` next to upload.
 * On failure: returns null (keep original upload).
 */
async function maybeTranscodeUploadedVideo(inputPath) {
  if (process.env.DISABLE_FFMPEG_TRANSCODE === '1') return null;
  const ext = path.extname(inputPath).toLowerCase();
  if (!['.mp4', '.mov', '.mkv', '.avi', '.webm', '.m4v'].includes(ext)) return null;

  const dir = path.dirname(inputPath);
  const base = path.basename(inputPath, ext);
  const tmpOut = path.join(dir, `${base}.tmp.web.mp4`);
  const finalPath = path.join(dir, `${base}.mp4`);

  try {
    await transcodeToBrowserMp4(inputPath, tmpOut);
    try {
      fs.unlinkSync(inputPath);
    } catch { /* ignore */ }
    if (finalPath !== tmpOut && fs.existsSync(finalPath)) {
      try {
        fs.unlinkSync(finalPath);
      } catch { /* ignore */ }
    }
    fs.renameSync(tmpOut, finalPath);
    return { finalPath, filename: `${base}.mp4` };
  } catch (e) {
    if (fs.existsSync(tmpOut)) {
      try {
        fs.unlinkSync(tmpOut);
      } catch { /* ignore */ }
    }
    console.warn('[upload] FFmpeg transcode skipped:', e.message);
    return null;
  }
}

module.exports = { maybeTranscodeUploadedVideo, transcodeToBrowserMp4 };
