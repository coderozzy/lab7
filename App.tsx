import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Button, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import Enemy, { EnemyRef } from './Enemy';

interface EnemyData {
  race: 'ork' | 'goblin' | 'troll';
  strength: number;
  stamina: number;
}

interface RandomEvent {
  type: 'strength_boost' | 'stamina_boost';
  value: number;
  message: string;
}

const SERVER_IP = __DEV__ ? '10.180.89.105' : 'localhost';
const SERVER_PORT = '3000';

const getBaseUrl = () => {
  if (Platform.OS === 'web') {
    return `http://localhost:${SERVER_PORT}`;
  }
  return `http://${SERVER_IP}:${SERVER_PORT}`;
};

const API_BASE_URL = getBaseUrl();
const WS_URL = API_BASE_URL.replace('http://', 'ws://').replace('https://', 'wss://');

if (__DEV__) {
  console.log('API Base URL:', API_BASE_URL);
  console.log('WebSocket URL:', WS_URL);
}

const App: React.FC = () => {
  const [characterStrength] = useState(15);
  const [characterStamina, setCharacterStamina] = useState(100);
  
  const [selectedEnemyType, setSelectedEnemyType] = useState<('ork' | 'goblin' | 'troll')>('ork');
  const [enemyStrength, setEnemyStrength] = useState(12);
  const [enemyStamina, setEnemyStamina] = useState(100);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const enemyRef = useRef<EnemyRef>(null);
  const wsRef = useRef<WebSocket | null>(null);
  
  const [gameOver, setGameOver] = useState(false);
  const [victory, setVictory] = useState(false);
  const [round, setRound] = useState(0);
  const [lastHit, setLastHit] = useState<string>('');
  const [randomEvent, setRandomEvent] = useState<string>('');

  useEffect(() => {
    const fetchEnemyData = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`${API_BASE_URL}/api/enemy`);
        if (!response.ok) {
          throw new Error('Failed to fetch enemy data');
        }
        const data: EnemyData = await response.json();
        setSelectedEnemyType(data.race);
        setEnemyStrength(data.strength);
        setEnemyStamina(data.stamina);
        if (enemyRef.current) {
          enemyRef.current.setStamina(data.stamina);
          enemyRef.current.setStrength(data.strength);
        }
        setLoading(false);
      } catch (err) {
        console.error('Error fetching enemy data:', err);
        const errorMessage = Platform.OS === 'web' 
          ? 'Server not running. Start server with: npm run server'
          : `Server not reachable. Make sure:\n1. Server is running (npm run server)\n2. URL is correct (use your computer's IP, not localhost)`;
        setError(errorMessage);
        const enemyTypes: ('ork' | 'goblin' | 'troll')[] = ['ork', 'goblin', 'troll'];
        setSelectedEnemyType(enemyTypes[Math.floor(Math.random() * enemyTypes.length)]);
        setEnemyStrength(12);
        setEnemyStamina(100);
        setLoading(false);
      }
    };

    fetchEnemyData();
  }, []);

  useEffect(() => {
    if (!gameOver && !loading) {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
      };

      ws.onmessage = (event) => {
        try {
          const eventData: RandomEvent = JSON.parse(event.data);
          handleRandomEvent(eventData);
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
      };

      return () => {
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close();
        }
      };
    } else if (gameOver && wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close();
      }
    }
  }, [gameOver, loading]);

  const handleRandomEvent = (event: RandomEvent) => {
    if (gameOver || !enemyRef.current || !enemyRef.current.isAlive()) {
      return;
    }

    if (event.type === 'strength_boost') {
      setEnemyStrength((prev: number) => {
        const newStrength = prev + event.value;
        if (enemyRef.current) {
          enemyRef.current.setStrength(newStrength);
        }
        return newStrength;
      });
      setRandomEvent(event.message);
    } else if (event.type === 'stamina_boost') {
      if (enemyRef.current) {
        enemyRef.current.addStamina(event.value);
      }
      setRandomEvent(event.message);
    }

    setTimeout(() => {
      setRandomEvent('');
    }, 3000);
  };

  const calculateHitPoints = (strength: number): number => {
    const randomValue = Math.floor(Math.random() * 6) + 1;
    const hitPoints = Math.floor((randomValue - 1 / 2) * strength);
    return hitPoints > 0 ? hitPoints : 1;
  };

  const handleFight = () => {
    if (gameOver) return;

    setRound((prev: number) => prev + 1);
    
    const characterHit = calculateHitPoints(characterStrength);
    if (enemyRef.current) {
      enemyRef.current.takeDamage(characterHit);
      setLastHit(`You hit for ${characterHit} damage!`);
      
      if (!enemyRef.current.isAlive()) {
        setGameOver(true);
        setVictory(true);
        return;
      }
    }

    const enemyHit = calculateHitPoints(enemyStrength);
    const newStamina = characterStamina - enemyHit;
    setCharacterStamina(newStamina);
    setLastHit((prev: string) => prev + `\nEnemy hits for ${enemyHit} damage!`);

    if (newStamina <= 0) {
      setCharacterStamina(0);
      setGameOver(true);
      setVictory(false);
    }
  };

  const resetGame = async () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }

    setCharacterStamina(100);
    setGameOver(false);
    setVictory(false);
    setRound(0);
    setLastHit('');
    setRandomEvent('');
    
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/enemy`);
      if (response.ok) {
        const data: EnemyData = await response.json();
        setSelectedEnemyType(data.race);
        setEnemyStrength(data.strength);
        setEnemyStamina(data.stamina);
        if (enemyRef.current) {
          enemyRef.current.setStamina(data.stamina);
          enemyRef.current.setStrength(data.strength);
        }
      }
    } catch (err) {
      console.error('Error fetching enemy data on reset:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Fight Game</Text>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.loadingText}>Loading opponent...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fight Game</Text>
      
      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}
      
      <View style={styles.characterContainer}>
        <Text style={styles.characterName}>Your Character</Text>
        <Text style={styles.stats}>Strength: {characterStrength}</Text>
        <Text style={styles.stats}>Stamina: {characterStamina}</Text>
        {characterStamina <= 0 && <Text style={styles.defeated}>DEFEATED!</Text>}
      </View>

      <Enemy ref={enemyRef} strength={enemyStrength} enemyType={selectedEnemyType} />

      <Text style={styles.roundInfo}>Round: {round}</Text>
      
      {lastHit !== '' && (
        <Text style={styles.lastHit}>{lastHit}</Text>
      )}

      {randomEvent !== '' && (
        <Text style={styles.randomEvent}>{randomEvent}</Text>
      )}

      <View style={styles.buttonContainer}>
        <Button
          title={gameOver ? "Game Over" : "Fight!"}
          onPress={handleFight}
          disabled={gameOver}
          color="#4CAF50"
        />
      </View>

      {gameOver && (
        <View style={styles.resultContainer}>
          <Text style={victory ? styles.victory : styles.defeat}>
            {victory ? 'Victory!' : 'Defeat...'}
          </Text>
          <View style={styles.buttonContainer}>
            <Button
              title="Reset Game"
              onPress={resetGame}
              color="#2196F3"
            />
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 30,
    color: '#333',
  },
  characterContainer: {
    alignItems: 'center',
    marginVertical: 20,
    padding: 15,
    backgroundColor: '#e3f2fd',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#2196F3',
    minWidth: 200,
  },
  characterName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 10,
  },
  stats: {
    fontSize: 18,
    marginVertical: 5,
    color: '#333',
  },
  defeated: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#d32f2f',
    marginTop: 10,
  },
  roundInfo: {
    fontSize: 20,
    fontWeight: 'bold',
    marginVertical: 10,
    color: '#666',
  },
  lastHit: {
    fontSize: 16,
    marginVertical: 10,
    color: '#666',
    textAlign: 'center',
    padding: 10,
    backgroundColor: '#f5f5f5',
    borderRadius: 5,
  },
  buttonContainer: {
    marginVertical: 15,
    minWidth: 200,
  },
  resultContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  victory: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 20,
  },
  defeat: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#d32f2f',
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 18,
    marginTop: 20,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: '#d32f2f',
    backgroundColor: '#ffebee',
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
    textAlign: 'center',
  },
  randomEvent: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ff9800',
    backgroundColor: '#fff3e0',
    padding: 10,
    borderRadius: 5,
    marginVertical: 10,
    textAlign: 'center',
  },
});

export default App;
