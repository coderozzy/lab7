import React, { useState, useRef } from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';
import Enemy, { EnemyRef } from './Enemy';

const App: React.FC = () => {
  const [characterStrength] = useState(15);
  const [characterStamina, setCharacterStamina] = useState(100);
  
  const enemyTypes: ('ork' | 'goblin' | 'troll')[] = ['ork', 'goblin', 'troll'];
  const [selectedEnemyType] = useState<('ork' | 'goblin' | 'troll')>(
    enemyTypes[Math.floor(Math.random() * enemyTypes.length)]
  );
  
  const getEnemyStrength = (type: 'ork' | 'goblin' | 'troll'): number => {
    switch (type) {
      case 'ork':
        return 12;
      case 'goblin':
        return 10;
      case 'troll':
        return 18;
      default:
        return 12;
    }
  };
  
  const [enemyStrength] = useState(getEnemyStrength(selectedEnemyType));
  const enemyRef = useRef<EnemyRef>(null);
  
  const [gameOver, setGameOver] = useState(false);
  const [victory, setVictory] = useState(false);
  const [round, setRound] = useState(0);
  const [lastHit, setLastHit] = useState<string>('');

  const calculateHitPoints = (strength: number): number => {
    const randomValue = Math.floor(Math.random() * 6) + 1;
    const hitPoints = Math.floor((randomValue - 1 / 2) * strength);
    return hitPoints > 0 ? hitPoints : 1;
  };

  const handleFight = () => {
    if (gameOver) return;

    setRound((prev) => prev + 1);
    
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
    setLastHit((prev) => prev + `\nEnemy hits for ${enemyHit} damage!`);

    if (newStamina <= 0) {
      setCharacterStamina(0);
      setGameOver(true);
      setVictory(false);
    }
  };

  const resetGame = () => {
    setCharacterStamina(100);
    setGameOver(false);
    setVictory(false);
    setRound(0);
    setLastHit('');
    if (enemyRef.current) {
      enemyRef.current.reset();
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fight Game</Text>
      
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
});

export default App;
