import React, { useState, useImperativeHandle, forwardRef, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface EnemyProps {
  strength: number;
  enemyType: 'ork' | 'goblin' | 'troll';
}

export interface EnemyRef {
  takeDamage: (damage: number) => void;
  getStamina: () => number;
  isAlive: () => boolean;
  reset: () => void;
  setStamina: (stamina: number) => void;
  setStrength: (strength: number) => void;
  addStamina: (amount: number) => void;
}

const Enemy = forwardRef<EnemyRef, EnemyProps>(({ strength: initialStrength, enemyType }, ref) => {
  const [stamina, setStamina] = useState(100);
  const [strength, setStrength] = useState(initialStrength);

  useEffect(() => {
    setStrength(initialStrength);
  }, [initialStrength]);

  useImperativeHandle(ref, () => ({
    takeDamage: (damage: number) => {
      setStamina((prevStamina) => {
        const newStamina = prevStamina - damage;
        return newStamina > 0 ? newStamina : 0;
      });
    },
    getStamina: () => stamina,
    isAlive: () => stamina > 0,
    reset: () => {
      setStamina(100);
      setStrength(initialStrength);
    },
    setStamina: (newStamina: number) => {
      setStamina(newStamina > 0 ? newStamina : 0);
    },
    setStrength: (newStrength: number) => {
      setStrength(newStrength);
    },
    addStamina: (amount: number) => {
      setStamina((prevStamina) => prevStamina + amount);
    },
  }));

  const getEnemyName = () => {
    switch (enemyType) {
      case 'ork':
        return 'Ork';
      case 'goblin':
        return 'Goblin';
      case 'troll':
        return 'Troll';
      default:
        return 'Enemy';
    }
  };

  const isAlive = stamina > 0;

  return (
    <View style={styles.container}>
      <Text style={styles.enemyName}>{getEnemyName()}</Text>
      <Text style={styles.stats}>Strength: {strength}</Text>
      <Text style={styles.stats}>Stamina: {stamina}</Text>
      {!isAlive && <Text style={styles.defeated}>DEFEATED!</Text>}
    </View>
  );
});

Enemy.displayName = 'Enemy';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 20,
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#d32f2f',
  },
  enemyName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#d32f2f',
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
});

export default Enemy;
