import { View, Text, StyleSheet, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const COLORS = {
  fast: '#2E7D32',    // deep green
  slow: '#F57C00',    // strong orange
  white: '#FFFFFF',
};


export default function HomeScreen() {
  const resetWorkout = () => {
    setStarted(false);
    setCompleted(false);
    setCurrentIndex(0);
    setTimeLeft(intervals[0].duration);
  };

  const intervals = Array(5)
    .fill(null)
    .flatMap(() => [
      { type: 'Slow Walking', duration: 180 },
      { type: 'Fast Walking', duration: 180 },
    ]);

  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(intervals[0].duration);
  const [completed, setCompleted] = useState(false);
  const [streak, setStreak] = useState(0);
  const [completedToday, setCompletedToday] = useState(false);

  const currentInterval = intervals[currentIndex];
  const isFast = currentInterval?.type === 'Fast Walking';

  const backgroundColor = !started || completed
  ? COLORS.white
  : isFast
    ? COLORS.fast
    : COLORS.slow;

  // Timer effect
  useEffect(() => {
    if (!started || completed) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === 1) {
          advanceInterval();
          return intervals[currentIndex + 1]?.duration ?? 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [started, currentIndex, completed]);

  const advanceInterval = async () => {
    if (currentIndex + 1 >= intervals.length) {
      const lastDate = await AsyncStorage.getItem('lastCompletedDate');

      let newStreak = 1;

      if (lastDate === yesterdayKey()) {
        newStreak = streak + 1;
      }

      await AsyncStorage.setItem('lastCompletedDate', todayKey());
      await AsyncStorage.setItem('streak', newStreak.toString());

      setStreak(newStreak);
      setCompletedToday(true);
      setCompleted(true);
      return;
    }

    setCurrentIndex((prev) => prev + 1);
  };


  useEffect(() => {
    const loadProgress = async () => {
      const lastDate = await AsyncStorage.getItem('lastCompletedDate');
      const savedStreak = await AsyncStorage.getItem('streak');

      if (savedStreak) {
        setStreak(parseInt(savedStreak, 10));
      }

      if (lastDate === todayKey()) {
        setCompletedToday(true);
      }
    };

    loadProgress();
  }, []);


  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (completed) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <StatusBar style="dark" />

        <Text style={styles.title}>Workout Complete 🎉</Text>
        <Text style={styles.subtitle}>See you tomorrow</Text>

        <Pressable style={styles.button} onPress={resetWorkout}>
          <Text style={styles.buttonText}>Back to Home</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <StatusBar style="dark" />

      {!started ? (
        <>
          <Text style={styles.title}>Japanese Interval Walking</Text>
          <Text style={styles.subtitle}>
            3 min slow • 3 min fast • 5 sets
          </Text>

          <Pressable
            style={styles.button}
            onPress={() => setStarted(true)}
          >
            <Text style={styles.buttonText}>Start Walking</Text>
          </Pressable>

          <Text style={styles.subtitle}>
            🔥 {streak}-day streak
          </Text>

          {completedToday && (
            <Text style={styles.subtitle}>
              Completed today ✅
            </Text>
          )}
        </>
      ) : (
        <>
          <Text style={styles.subtitle}>
            Set {Math.floor(currentIndex / 2) + 1} of 5
          </Text>

          <Text style={styles.title}>
            {intervals[currentIndex].type}
          </Text>

          <Text style={styles.timer}>
            {formatTime(timeLeft)}
          </Text>
        </>
      )}
    </View>
  );
}

const todayKey = () => {
  const d = new Date();
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
};

const yesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

const styles = StyleSheet.create({
  timer: {
    fontSize: 72,        // was ~48
    fontWeight: '800',
    marginTop: 24,
  },
  button: {
    marginTop: 32,
    backgroundColor: '#000',
    paddingVertical: 20,   // bigger tap area
    paddingHorizontal: 40,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 22,        // was ~16
    fontWeight: '700',
  },
  container: {
    flex: 1,
    backgroundColor: '#ffffff', // 👈 force white
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 36,        // was ~24
    fontWeight: '700',
    marginBottom: 16,
    color: '#000000',
  },
  subtitle: {
    fontSize: 20,        // was ~16
    color: '#333333',
    textAlign: 'center',
  },
});
