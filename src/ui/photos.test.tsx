import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toGrams } from './MeasureFields';
import { PhotoGallery, PhotoTile } from './Photos';

// jsdom no implementa los diálogos modales.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')); };
});

test('la miniatura enseña todas las fotos y dice cuántas hay', () => {
  render(<PhotoTile urls={['a', 'b']} />);
  expect(screen.getByTestId('photo-tile').querySelectorAll('img')).toHaveLength(2);
  expect(screen.getByText('2 fotos')).toBeInTheDocument();
});

test('al tocar una foto se abre entera y se puede pasar a la siguiente y cerrar', async () => {
  render(<PhotoGallery urls={['a', 'b']} alt="Baila de Ana" />);
  await userEvent.click(screen.getByRole('button', { name: /foto 1 de 2/ }));
  const viewer = screen.getByRole('dialog', { name: 'Foto entera' });
  await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }));
  expect(viewer.querySelector('img')).toHaveAttribute('src', 'b');
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar foto' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test.each([['800', 800], ['1.200', 1200], ['1200,4', 1200], ['', undefined], ['x', undefined]])('peso «%s» en gramos', (v, g) => {
  expect(toGrams(v)).toBe(g);
});
