import React from 'react';

import {
  FeatureRequestIcon,
  SupportMessageScreen,
} from '@/components/support/support-message-screen';

const FEATURE_TOPICS = [
  'Antrenman',
  'Program',
  'Beslenme',
  'İlerleme',
  'Yapay Zeka',
  'Tasarım',
  'Bildirim',
  'Diğer',
] as const;

export default function FeatureRequestScreen() {
  return (
    <SupportMessageScreen
      category="feature_request"
      headerTitle="Özellik İsteği"
      placeholder="Aklınızdaki özelliği detaylıca anlatın... (Örn: Antrenman notlarına fotoğraf ekleme, özel RPE grafikleri...)"
      submitLabel="Gönder"
      subject="Özellik İsteği"
      successToastMessage="Özellik isteğin geliştirici ekibe iletildi"
      topics={FEATURE_TOPICS}
      accent={{
        main: '#F59E0B',
        light: '#FBBF24',
        bg: 'rgba(245, 158, 11, 0.14)',
        border: 'rgba(245, 158, 11, 0.35)',
      }}
      icon={<FeatureRequestIcon size={20} color="#FBBF24" />}
    />
  );
}
