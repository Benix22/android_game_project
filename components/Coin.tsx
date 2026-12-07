import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

/** Small coin icon + amount. */
export const Coins: React.FC<{ amount: number | string; size?: number; color?: string }> = ({ amount, size = 18, color = 'white' }) => (
    <View style={styles.row}>
        <View style={[styles.coin, { width: size, height: size, borderRadius: size / 2 }]}>
            <View style={[styles.inner, { width: size * 0.55, height: size * 0.55, borderRadius: size }]} />
        </View>
        <Text style={[styles.text, { fontSize: size, color }]}>{amount}</Text>
    </View>
);

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    coin: {
        backgroundColor: '#FFC83D',
        borderWidth: 2,
        borderColor: '#E09B00',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 6,
    },
    inner: {
        borderWidth: 1.5,
        borderColor: '#E09B00',
    },
    text: {
        fontWeight: 'bold',
    },
});
