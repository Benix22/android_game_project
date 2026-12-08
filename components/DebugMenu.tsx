import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { FAST_BALLS_PER_LEVEL, NORMAL_BALLS_PER_LEVEL } from '../constants/GameConfig';
import { Coins } from './Coin';

/** Hidden test panel (Spanish only: it's for the developer, not for players). */
interface DebugMenuProps {
    coins: number;
    fastLevels: boolean;
    onAddCoins: (n: number) => void;
    onSetCoins: (n: number) => void;
    onStartLevel: (level: number) => void;
    onBossNow: () => void;
    onAllPowers: () => void;
    onToggleFast: (v: boolean) => void;
    onUnlockAll: () => void;
    onLockAll: () => void;
    onResetChest: () => void;
    onResetBest: () => void;
    onShowTutorial: () => void;
    onClose: () => void;
}

const Btn = ({ label, onPress, color = 'rgba(255,255,255,0.12)' }: { label: string; onPress: () => void; color?: string }) => (
    <TouchableOpacity style={[styles.btn, { backgroundColor: color }]} onPress={onPress}>
        <Text style={styles.btnText}>{label}</Text>
    </TouchableOpacity>
);

export const DebugMenu: React.FC<DebugMenuProps> = p => (
    <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} style={styles.container}>
        <View style={styles.header}>
            <Text style={styles.title}>🛠 Menú de pruebas</Text>
            <TouchableOpacity onPress={p.onClose} hitSlop={12}>
                <Text style={styles.close}>✕</Text>
            </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.section}>Monedas</Text>
            <View style={styles.row}><Coins amount={p.coins} size={20} /></View>
            <View style={styles.row}>
                <Btn label="+100" onPress={() => p.onAddCoins(100)} />
                <Btn label="+1.000" onPress={() => p.onAddCoins(1000)} />
                <Btn label="+10.000" onPress={() => p.onAddCoins(10000)} />
                <Btn label="Poner a 0" onPress={() => p.onSetCoins(0)} color="rgba(255,94,94,0.3)" />
            </View>

            <Text style={styles.section}>Empezar en el nivel</Text>
            <View style={styles.row}>
                {[1, 2, 3, 4, 5, 6].map(l => <Btn key={l} label={`${l}`} onPress={() => p.onStartLevel(l)} color="rgba(255,215,0,0.25)" />)}
            </View>

            <Text style={styles.section}>Jugabilidad</Text>
            <View style={styles.row}>
                <Btn label="👑 Jefe ahora" onPress={p.onBossNow} color="rgba(255,77,109,0.3)" />
                <Btn label="⚡ Con todos los potenciadores" onPress={p.onAllPowers} color="rgba(192,139,255,0.3)" />
            </View>

            <Text style={styles.section}>Niveles rápidos</Text>
            <View style={[styles.row, styles.switchRow]}>
                <Text style={styles.label}>
                    {p.fastLevels ? `${FAST_BALLS_PER_LEVEL} bolas por nivel` : `${NORMAL_BALLS_PER_LEVEL} bolas por nivel (normal)`}
                </Text>
                <Switch value={p.fastLevels} onValueChange={p.onToggleFast} />
            </View>

            <Text style={styles.section}>Tienda</Text>
            <View style={styles.row}>
                <Btn label="Desbloquear todo" onPress={p.onUnlockAll} color="rgba(0,204,102,0.3)" />
                <Btn label="Quitar todo" onPress={p.onLockAll} color="rgba(255,94,94,0.3)" />
            </View>

            <Text style={styles.section}>Reiniciar</Text>
            <View style={styles.row}>
                <Btn label="Cofre diario" onPress={p.onResetChest} />
                <Btn label="Récord" onPress={p.onResetBest} />
                <Btn label="Ver tutorial" onPress={p.onShowTutorial} />
            </View>

            <Text style={styles.note}>
                Este menú se quita poniendo ENABLE_DEBUG_MENU = false en constants/GameConfig.ts antes de publicar.
            </Text>
        </ScrollView>
    </Animated.View>
);

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#101016',
        paddingTop: 50,
        zIndex: 90,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 6,
    },
    title: {
        color: 'white',
        fontSize: 22,
        fontWeight: '900',
    },
    close: {
        color: 'white',
        fontSize: 24,
    },
    content: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    section: {
        color: 'rgba(255,255,255,0.55)',
        fontSize: 13,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginTop: 20,
        marginBottom: 8,
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        alignItems: 'center',
    },
    switchRow: {
        justifyContent: 'space-between',
    },
    label: {
        color: 'white',
        fontSize: 15,
    },
    btn: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        minWidth: 44,
        alignItems: 'center',
    },
    btnText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 15,
    },
    note: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
        marginTop: 28,
    },
});
