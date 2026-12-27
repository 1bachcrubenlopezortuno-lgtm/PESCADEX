import piexif from 'piexifjs';
import { parseExifDate, readPhotoInfo } from './photoInfo';

function jpeg(exif?: object): File {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 20;
  let url = canvas.toDataURL('image/jpeg');
  if (exif) url = piexif.insert(piexif.dump(exif), url);
  return new File([Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0))], 'f.jpg', { type: 'image/jpeg' });
}

test('lee la hora local y el sitio de una foto', async () => {
  const info = await readPhotoInfo(jpeg({
    Exif: { [piexif.ExifIFD.DateTimeOriginal]: '2026:12:26 09:12:33' },
    GPS: {
      [piexif.GPSIFD.GPSLatitudeRef]: 'N', [piexif.GPSIFD.GPSLatitude]: [[36, 1], [30, 1], [0, 1]],
      [piexif.GPSIFD.GPSLongitudeRef]: 'W', [piexif.GPSIFD.GPSLongitude]: [[6, 1], [15, 1], [0, 1]],
    },
  }));
  expect(info.takenAt).toEqual(new Date(2026, 11, 26, 9, 12, 33));
  expect(info.at!.lat).toBeCloseTo(36.5);
  expect(info.at!.lng).toBeCloseTo(-6.25);
});
test('sin datos, o si no es una imagen, queda vacío', async () => {
  expect(await readPhotoInfo(jpeg())).toMatchObject({ takenAt: null, at: null });
  expect(await readPhotoInfo(new File(['nada'], 'x.heic'))).toMatchObject({ takenAt: null, at: null });
});
test('una fecha imposible o futura no vale', () => {
  expect(parseExifDate('0000:00:00 00:00:00')).toBeNull();
  expect(parseExifDate('2999:01:01 10:00:00')).toBeNull();
});
