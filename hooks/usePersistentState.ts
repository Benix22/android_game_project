import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/**
 * State that survives app restarts (stored as JSON in AsyncStorage).
 * `loaded` is false until the stored value has been read.
 */
export function usePersistentState<T>(key: string, initial: T) {
    const [value, setValue] = useState<T>(initial);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        let cancelled = false;
        AsyncStorage.getItem(key)
            .then(raw => {
                if (!cancelled && raw != null) setValue(JSON.parse(raw) as T);
            })
            .catch(() => { })
            .finally(() => { if (!cancelled) setLoaded(true); });
        return () => { cancelled = true; };
    }, [key]);

    const save = useCallback((next: T) => {
        setValue(next);
        AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => { });
    }, [key]);

    return [value, save, loaded] as const;
}
