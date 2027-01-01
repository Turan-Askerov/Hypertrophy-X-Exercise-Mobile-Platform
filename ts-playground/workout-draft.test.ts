import assert from 'node:assert/strict';

import {
  editWorkoutDraft,
  getWorkoutDraftStore,
  hasUnsavedWorkoutDraft,
  workoutDraft,
} from '../src/lib/workout-draft.ts';
import type { Exercise } from '../src/types/exercise.ts';

workoutDraft.reset();
editWorkoutDraft.reset();

// 1. Slot çözümlemesi doğru depoyu döndürmeli
assert.equal(getWorkoutDraftStore(), workoutDraft);
assert.equal(getWorkoutDraftStore('create'), workoutDraft);
assert.equal(getWorkoutDraftStore('edit'), editWorkoutDraft);

// Boş taslak hasUnsavedWorkoutDraft = false dönmeli
assert.equal(hasUnsavedWorkoutDraft(workoutDraft.getSnapshot()), false);

// 2. Aktif yeni kayıt taslağı ile geçmiş düzenleme taslağı birbirini ezmemeli
const benchPress: Exercise = {
  id: 'bench-press',
  name: 'Barbell Bench Press',
  muscle: 'Göğüs',
  muscle_group: 'Göğüs',
  is_bodyweight: false,
};

const squat: Exercise = {
  id: 'back-squat',
  name: 'Barbell Back Squat',
  muscle: 'Bacak',
  muscle_group: 'Bacak',
  is_bodyweight: false,
};

workoutDraft.setDate('2026-12-07');
assert.equal(hasUnsavedWorkoutDraft(workoutDraft.getSnapshot()), false);

// Yalnızca seans türü seçimi yarım kalan taslak sayılmamalı
workoutDraft.setSessionType('Push');
assert.equal(hasUnsavedWorkoutDraft(workoutDraft.getSnapshot()), false);

workoutDraft.setNotes('Canlı salon notu');
assert.equal(hasUnsavedWorkoutDraft(workoutDraft.getSnapshot()), true);
workoutDraft.addExercise(benchPress);
assert.equal(hasUnsavedWorkoutDraft(workoutDraft.getSnapshot()), true);

editWorkoutDraft.loadWorkout({
  date: '2026-12-01',
  session_type: 'Leg',
  notes: 'Eski bacak seansı',
  gym_id: 'gym-1',
  gym_name: 'Merkez Salon',
  exercises: [
    {
      exercise_id: 'back-squat',
      exercise_name: 'Barbell Back Squat',
      muscle_group: 'Bacak',
      is_bodyweight: false,
      sets_data: [
        { weight_kg: 100, reps: 8, rir: 2, _id: 's1' },
        { weight_kg: 100, reps: 8, rir: 2, _id: 's2' },
      ],
    },
  ],
});

// Düzenleme slotunda mutasyon yap (not değiştir, egzersiz ekle)
editWorkoutDraft.setNotes('Güncellenmiş bacak seansı');
editWorkoutDraft.addExercise(benchPress);

// Yeni kayıt slotu tamamen korunmalı
const createSnap = workoutDraft.getSnapshot();
assert.equal(createSnap.date, '2026-12-07');
assert.equal(createSnap.session_type, 'Push');
assert.equal(createSnap.notes, 'Canlı salon notu');
assert.equal(createSnap.exercises.length, 1);
assert.equal(createSnap.exercises[0].exercise_id, 'bench-press');

// Düzenleme slotu güncellenmiş kalmalı
const editSnap = editWorkoutDraft.getSnapshot();
assert.equal(editSnap.date, '2026-12-01');
assert.equal(editSnap.session_type, 'Leg');
assert.equal(editSnap.notes, 'Güncellenmiş bacak seansı');
assert.equal(editSnap.exercises.length, 2);

// 3. Düzenleme slotu sıfırlandığında yeni kayıt slotuna dokunulmamalı
editWorkoutDraft.reset();
assert.equal(editWorkoutDraft.getSnapshot().exercises.length, 0);
assert.equal(workoutDraft.getSnapshot().exercises.length, 1);
assert.equal(workoutDraft.getSnapshot().session_type, 'Push');

// Oluşturma slotunda ikinci hareket testi
workoutDraft.addExercise(squat);
assert.equal(workoutDraft.getSnapshot().exercises.length, 2);
workoutDraft.reset();

// 4. Sadece not varsa da hasUnsavedWorkoutDraft = true dönmeli
workoutDraft.setNotes('   Isınma notu   ');
assert.equal(hasUnsavedWorkoutDraft(workoutDraft.getSnapshot()), true);
workoutDraft.setNotes('   ');
assert.equal(hasUnsavedWorkoutDraft(workoutDraft.getSnapshot()), false);

// 5. hydrate() set _id üretmeli, ağırlık/tekrar clamp etmeli ve dinleyicileri tetiklemeli
let notified = 0;
const unsubscribe = workoutDraft.subscribe(() => {
  notified += 1;
});

workoutDraft.hydrate({
  date: '2026-12-18',
  session_type: 'Pull',
  notes: 'Geri yüklenen not',
  gym_id: 'gym-2',
  gym_name: 'Salon 2',
  exercises: [
    {
      exercise_id: 'pull-up',
      exercise_name: 'Pull Up',
      muscle_group: 'Sırt',
      is_bodyweight: true,
      sets_data: [
        { weight_kg: -10, reps: 99999, rir: 1 },
        { weight_kg: 99999, reps: -5, rir: 2, _id: 'existing-id' },
      ],
    },
  ],
});

unsubscribe();
assert.equal(notified, 1);

const hydrated = workoutDraft.getSnapshot();
assert.equal(hydrated.date, '2026-12-18');
assert.equal(hydrated.session_type, 'Pull');
assert.equal(hydrated.notes, 'Geri yüklenen not');
assert.equal(hydrated.gym_id, 'gym-2');
assert.equal(hydrated.gym_name, 'Salon 2');
assert.equal(hydrated.exercises.length, 1);
assert.equal(hydrated.exercises[0].sets_data.length, 2);
assert.ok(hydrated.exercises[0].sets_data[0]._id);
assert.equal(hydrated.exercises[0].sets_data[1]._id, 'existing-id');
assert.equal(hydrated.exercises[0].sets_data[0].weight_kg, 0);
assert.ok(hydrated.exercises[0].sets_data[0].reps <= 1000);
assert.ok(hydrated.exercises[0].sets_data[1].weight_kg <= 1000);
assert.equal(hydrated.exercises[0].sets_data[1].reps, 0);
assert.equal(editWorkoutDraft.getSnapshot().exercises.length, 0);

workoutDraft.reset();
console.log('workout-draft testleri geçti ✅');
