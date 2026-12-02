import { useTranslation } from 'react-i18next';
import type { Photo } from '../types';

/** «Сурет: {author}, {collection}, {year}. Лицензия: {license}» (localised). */
export function useCreditLine() {
  const { t } = useTranslation();
  return (p: Photo) =>
    t('photo.credit', {
      author: p.author,
      collection: p.collection,
      year: p.year ? `, ${p.yearApproximate ? '~' : ''}${p.year}` : '',
      license: p.licenseLabel ?? t(`photo.license.${p.license}`),
    });
}
