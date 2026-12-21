import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FlippableAnatomyBody } from '@/components/anatomy/flippable-anatomy-body';
import { SessionAnatomyModal } from '@/components/anatomy/session-anatomy-modal';
import type { SessionAnatomyData } from '@/lib/anatomy-map';

export interface HomeAnatomyCardProps {
  anatomy: SessionAnatomyData;
  gender: 'male' | 'female';
  sessionTitle: string;
  exerciseCount: number;
  totalSets: number;
}

export const HomeAnatomyCard = React.memo(function HomeAnatomyCard({
  anatomy,
  gender,
  sessionTitle,
  exerciseCount,
  totalSets,
}: HomeAnatomyCardProps) {
  const [side, setSide] = useState<'front' | 'back'>(anatomy.defaultSide);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setSide(anatomy.defaultSide);
  }, [anatomy.defaultSide, sessionTitle]);

  const handleOpenModal = useCallback(() => {
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const badgeText = anatomy.isRest ? 'DİNLENME' : side === 'back' ? 'ARKA' : 'ÖN';
  const badgeColor = anatomy.isRest
    ? '#F4C35C'
    : anatomy.primarySummary.length > 0
      ? '#FCA5A5'
      : '#94A3B8';

  return (
    <>
      <View style={styles.box}>
        <FlippableAnatomyBody
          bodyData={anatomy.bodyData}
          gender={gender}
          side={side}
          scale={0.225}
          width={76}
          height={92}
          onSideChange={setSide}
          onTap={handleOpenModal}
        />
        <Text style={[styles.label, { color: badgeColor }]} numberOfLines={1}>
          {badgeText}
        </Text>
      </View>

      {modalOpen ? (
        <SessionAnatomyModal
          visible={modalOpen}
          sessionTitle={sessionTitle}
          exerciseCount={exerciseCount}
          totalSets={totalSets}
          anatomy={anatomy}
          gender={gender}
          initialSide={side}
          onClose={handleCloseModal}
        />
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  box: {
    width: 84,
    height: 112,
    backgroundColor: '#0B1020',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.30)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  label: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    textAlign: 'center',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
