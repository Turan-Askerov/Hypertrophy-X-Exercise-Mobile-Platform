import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PersonalRecordsShimmer } from '@/components/progress/progress-shimmers';
import {
  C,
  ChevronDownIcon,
  ConnectionErrorNotice,
  EmptySessionsCard,
} from '@/components/progress/progress-theme';
import { SmoothAccordion, SmoothAccordionChevron } from '@/components/ui/smooth-accordion';
import type { PrGroupData } from '@/lib/personal-records';

export const PersonalRecordsTab = React.memo(function PersonalRecordsTab({
  totalRecordsCount,
  prGroups,
  expandedPrGroups,
  onToggleGroup,
  onPressGraph,
  showProgressLoading,
  isProgressError,
  errorTitle,
  errorMessage,
  onRetry,
}: {
  totalRecordsCount: number;
  prGroups: PrGroupData[];
  expandedPrGroups: Record<string, boolean>;
  onToggleGroup: (groupId: string) => void;
  onPressGraph: (exerciseName: string) => void;
  showProgressLoading: boolean;
  isProgressError: boolean;
  errorTitle: string;
  errorMessage: string;
  onRetry: () => void;
}) {
  return (
    <View style={{ marginTop: 8 }}>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Kişisel Rekorlar</Text>
          <Text style={styles.sectionSubtitle}>En iyi derecelerin</Text>
        </View>
        {totalRecordsCount > 0 && (
          <View style={styles.badgeSuccess}>
            <Text style={styles.badgeSuccessText}>● {totalRecordsCount} rekor</Text>
          </View>
        )}
      </View>

      {prGroups.length > 0 ? (
        <View style={styles.prTableContainer}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableColHeader, { flex: 1 }]}>HAREKET</Text>
            <Text style={[styles.tableColHeader, { width: 90, textAlign: 'right' }]}>
              AĞIRLIK
            </Text>
            <Text style={[styles.tableColHeader, { width: 70, textAlign: 'right' }]}>
              TEKRAR
            </Text>
          </View>

          {prGroups.map((group, groupIndex) => {
            const isCollapsed = !expandedPrGroups[group.id];
            const isLastGroup = groupIndex === prGroups.length - 1;
            return (
              <View key={group.title}>
                <Pressable
                  style={({ pressed }) => [
                    styles.prGroupDividerRow,
                    pressed && styles.prGroupDividerRowPressed,
                    isLastGroup && isCollapsed && { borderBottomWidth: 0 },
                  ]}
                  onPress={() => onToggleGroup(group.id)}
                >
                  <View style={styles.prGroupDividerLeft}>
                    <View style={[styles.prGroupDot, { backgroundColor: group.dotColor }]} />
                    <Text numberOfLines={1} style={styles.prGroupDividerText}>
                      {group.title}
                    </Text>
                  </View>
                  <View style={styles.prGroupChevron}>
                    <SmoothAccordionChevron isOpen={!isCollapsed}>
                      <ChevronDownIcon size={13} color="#64748B" />
                    </SmoothAccordionChevron>
                  </View>
                </Pressable>

                <SmoothAccordion isOpen={!isCollapsed} naturalHeightWhenSettled>
                  {group.items.map((record, itemIndex) => {
                    const isLastRow = isLastGroup && itemIndex === group.items.length - 1;
                    return (
                      <Pressable
                        key={`${group.title}-${record.name}-${itemIndex}`}
                        style={[
                          styles.prTableRow,
                          itemIndex % 2 === 1 && styles.prTableRowAlt,
                          isLastRow && { borderBottomWidth: 0 },
                        ]}
                        onPress={() => onPressGraph(record.name)}
                      >
                        <View style={{ flex: 1 }}>
                          <Text numberOfLines={2} style={styles.prExerciseName}>
                            {record.name}
                          </Text>
                          <View style={styles.prSubtitleRow}>
                            <Text
                              numberOfLines={1}
                              style={[styles.prDateAndMuscleText, styles.prSubtitleMuscle]}
                            >
                              {record.muscle}
                            </Text>
                            {Boolean(record.date) && (
                              <Text
                                numberOfLines={1}
                                style={[styles.prDateAndMuscleText, styles.prSubtitleDate]}
                              >
                                {` · ${record.date}`}
                              </Text>
                            )}
                          </View>
                        </View>

                        <View style={styles.prWeightCol}>
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.85}
                            style={styles.prWeightValue}
                          >
                            {record.weight}
                          </Text>
                        </View>

                        <View style={styles.prRepsCol}>
                          <Text numberOfLines={1} style={styles.prRepsValue}>
                            {record.reps}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </SmoothAccordion>
              </View>
            );
          })}
        </View>
      ) : showProgressLoading ? (
        <PersonalRecordsShimmer />
      ) : isProgressError ? (
        <ConnectionErrorNotice
          title={errorTitle}
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : (
        <EmptySessionsCard
          title="Kayıtlı Seans Bulunamadı"
          subtitle="Henüz kayıtlı bir kişisel rekorun bulunmuyor. Antrenmanlarını kaydettikçe her egzersizdeki en iyi derecelerin burada otomatik olarak listelenecektir."
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: C.muted,
    fontSize: 11,
    marginTop: 2,
  },
  badgeSuccess: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(67, 214, 173, 0.35)',
    backgroundColor: 'rgba(67, 214, 173, 0.1)',
  },
  badgeSuccessText: {
    color: C.mint,
    fontSize: 10,
    fontWeight: '700',
  },
  prTableContainer: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.14)',
    backgroundColor: '#0D1220',
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#11182A',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.12)',
  },
  tableColHeader: {
    color: '#7C8BA1',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  prGroupDividerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#101728',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.08)',
  },
  prGroupDividerRowPressed: {
    backgroundColor: '#141D33',
  },
  prGroupDividerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  prGroupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  prGroupDividerText: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  prGroupChevron: {
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#0D1220',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.07)',
  },
  prTableRowAlt: {
    backgroundColor: '#101626',
  },
  prExerciseName: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 17,
  },
  prSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  prDateAndMuscleText: {
    color: '#7C8BA1',
    fontSize: 11,
    fontWeight: '500',
  },
  prSubtitleMuscle: {
    flexShrink: 1,
  },
  prSubtitleDate: {
    flexShrink: 0,
  },
  prWeightCol: {
    width: 90,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  prWeightValue: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  prRepsCol: {
    width: 70,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  prRepsValue: {
    color: '#7DD3FC',
    fontSize: 12.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
