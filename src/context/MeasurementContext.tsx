import React, { createContext, useContext, useState, useEffect } from 'react';
import { Measurement, AreaUnit, UploadedMap } from '../types';
import { AREA_UNITS } from '../utils/units';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import L from 'leaflet';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  setDoc,
  getDoc
} from 'firebase/firestore';
import { useAuth } from './AuthContext';

interface MeasurementContextType {
  measurements: Measurement[];
  saveMeasurement: (measurement: Omit<Measurement, 'id' | 'timestamp'>) => void;
  deleteMeasurement: (id: string) => void;
  customUnits: AreaUnit[];
  addCustomUnit: (unit: Omit<AreaUnit, 'id'>) => void;
  deleteCustomUnit: (id: string) => void;
  preferredUnitId: string;
  setPreferredUnitId: (id: string) => void;
  labelColor: string;
  setLabelColor: (color: string) => void;
  allUnits: AreaUnit[];
  activeImage: string | null;
  setActiveImage: (image: string | null) => void;
  activeMapPoints: L.LatLng[];
  setActiveMapPoints: (points: L.LatLng[]) => void;
  activeImagePoints: L.LatLng[];
  setActiveImagePoints: (points: L.LatLng[]) => void;
  activeMapLayers: { id: string, points: L.LatLng[], name: string }[];
  setActiveMapLayers: (layers: { id: string, points: L.LatLng[], name: string }[]) => void;
  activeImageLayers: { id: string, points: L.LatLng[], name: string }[];
  setActiveImageLayers: (layers: { id: string, points: L.LatLng[], name: string }[]) => void;
  pixelsPerFoot: number;
  setPixelsPerFoot: (px: number) => void;
  loadMeasurement: (measurement: Measurement) => void;
  notification: { message: string, type: 'success' | 'error' } | null;
  setNotification: (notif: { message: string, type: 'success' | 'error' } | null) => void;
  uploadedMaps: UploadedMap[];
  addUploadedMap: (map: Omit<UploadedMap, 'id' | 'timestamp' | 'userId'>) => Promise<void>;
  deleteUploadedMap: (id: string) => Promise<void>;
}

const MeasurementContext = createContext<MeasurementContextType | undefined>(undefined);

export function MeasurementProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [customUnits, setCustomUnits] = useState<AreaUnit[]>([]);
  const [uploadedMaps, setUploadedMaps] = useState<UploadedMap[]>([]);
  const [preferredUnitId, setPreferredUnitIdState] = useState<string>('shotok');
  const [labelColor, setLabelColorState] = useState<string>('#ffffff');
  
  // Persistent working state
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [activeMapPoints, setActiveMapPoints] = useState<L.LatLng[]>([]);
  const [activeImagePoints, setActiveImagePoints] = useState<L.LatLng[]>([]);
  const [activeMapLayers, setActiveMapLayers] = useState<{ id: string, points: L.LatLng[], name: string }[]>([]);
  const [activeImageLayers, setActiveImageLayers] = useState<{ id: string, points: L.LatLng[], name: string }[]>([]);
  const [pixelsPerFoot, setPixelsPerFoot] = useState<number>(1);
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  const loadMeasurement = (m: Measurement) => {
    if (m.mode === 'map') {
      setActiveMapPoints([]); // Clear current
      if (m.layers && m.layers.length > 0) {
        // Convert plain points back to L.LatLng
        const layers = m.layers.map(l => ({
          id: l.id,
          name: l.name,
          points: l.points.map(p => new L.LatLng(p.lat, p.lng))
        }));
        setActiveMapLayers(layers);
      } else {
        setActiveMapPoints(m.points.map(p => new L.LatLng(p.lat, p.lng)));
        setActiveMapLayers([]);
      }
      // Future: Restore map center/zoom if we add a ref to map in context or use a message bus
    } else {
      setActiveImagePoints([]); // Clear current
      if (m.imageUrl && m.imageWidth && m.imageHeight) {
        setActiveImage(JSON.stringify({
          url: m.imageUrl,
          width: m.imageWidth,
          height: m.imageHeight
        }));
      }
      if (m.pixelsPerFoot) {
        setPixelsPerFoot(m.pixelsPerFoot);
      }
      
      if (m.layers && m.layers.length > 0) {
        const layers = m.layers.map(l => ({
          id: l.id,
          name: l.name,
          points: l.points.map(p => new L.LatLng(p.lat, p.lng))
        }));
        setActiveImageLayers(layers);
      } else {
        setActiveImagePoints(m.points.map(p => new L.LatLng(p.lat, p.lng)));
        setActiveImageLayers([]);
      }
    }
  };

  // Load from Local Storage (Fallback or Initial)
  useEffect(() => {
    if (!user) {
      const saved = localStorage.getItem('land_calculations');
      if (saved) {
        try { setMeasurements(JSON.parse(saved)); } catch (e) { console.error(e); }
      }

      const savedUnits = localStorage.getItem('land_custom_units');
      if (savedUnits) {
        try { setCustomUnits(JSON.parse(savedUnits)); } catch (e) { console.error(e); }
      }

      const savedMaps = localStorage.getItem('land_uploaded_maps');
      if (savedMaps) {
        try { setUploadedMaps(JSON.parse(savedMaps)); } catch (e) { console.error(e); }
      }

      const savedPref = localStorage.getItem('land_preferred_unit');
      if (savedPref) setPreferredUnitIdState(savedPref);

      const savedColor = localStorage.getItem('land_label_color');
      if (savedColor) setLabelColorState(savedColor);
    }
  }, [user]);

  // Load from Firestore when user is logged in
  useEffect(() => {
    if (!user) return;

    // Listen for measurements
    const mPath = `users/${user.uid}/measurements`;
    const mQuery = query(collection(db, mPath), orderBy('timestamp', 'desc'));
    const unsubscribeM = onSnapshot(mQuery, 
      (snapshot) => {
        const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Measurement));
        setMeasurements(docs);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, mPath)
    );

    // Listen for custom units
    const uPath = `users/${user.uid}/customUnits`;
    const unsubscribeU = onSnapshot(collection(db, uPath), 
      (snapshot) => {
        const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AreaUnit));
        setCustomUnits(docs);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, uPath)
    );

    // Listen for uploaded maps
    const mapsPath = `users/${user.uid}/uploadedMaps`;
    const mapsQuery = query(collection(db, mapsPath), orderBy('timestamp', 'desc'));
    const unsubscribeMaps = onSnapshot(mapsQuery,
      (snapshot) => {
        const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as UploadedMap));
        setUploadedMaps(docs);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, mapsPath)
    );

    // Get preferred unit
    const pPath = `users/${user.uid}/settings/preferences`;
    const loadPref = async () => {
      try {
        const snap = await getDoc(doc(db, pPath));
        if (snap.exists()) {
          const data = snap.data();
          if (data.preferredUnitId) {
            setPreferredUnitIdState(data.preferredUnitId);
          }
          if (data.labelColor) {
            setLabelColorState(data.labelColor);
          }
        }
      } catch (error) { 
        handleFirestoreError(error, OperationType.GET, pPath);
      }
    };
    loadPref();

    return () => {
      unsubscribeM();
      unsubscribeU();
      unsubscribeMaps();
    };
  }, [user]);

  const saveMeasurement = async (newM: Omit<Measurement, 'id' | 'timestamp'>) => {
    const timestamp = Date.now();
    // Ensure unit is never undefined
    const measurementToSave = {
      ...newM,
      unit: newM.unit || preferredUnitId || 'shotok',
      timestamp,
    };

    try {
      if (user) {
        const path = `users/${user.uid}/measurements`;
        await addDoc(collection(db, path), {
          ...measurementToSave,
          userId: user.uid
        });
      } else {
        const measurement: Measurement = {
          ...measurementToSave,
          id: Math.random().toString(36).substr(2, 9),
        };
        setMeasurements(prev => {
          const updated = [measurement, ...prev];
          localStorage.setItem('land_calculations', JSON.stringify(updated));
          return updated;
        });
      }
      setNotification({ message: 'Measurement saved successfully!', type: 'success' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      if (user) handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/measurements`);
      setNotification({ message: 'Failed to save measurement.', type: 'error' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const deleteMeasurement = async (id: string) => {
    if (user) {
      const path = `users/${user.uid}/measurements/${id}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    } else {
      setMeasurements(prev => {
        const updated = prev.filter(m => m.id !== id);
        localStorage.setItem('land_calculations', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const addCustomUnit = async (unit: Omit<AreaUnit, 'id'>) => {
    if (user) {
      const path = `users/${user.uid}/customUnits`;
      try {
        await addDoc(collection(db, path), {
          ...unit,
          userId: user.uid
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    } else {
      const newUnit: AreaUnit = {
        ...unit,
        id: `custom_${Math.random().toString(36).substr(2, 9)}`,
      };
      const updated = [...customUnits, newUnit];
      setCustomUnits(updated);
      localStorage.setItem('land_custom_units', JSON.stringify(updated));
    }
  };

  const deleteCustomUnit = async (id: string) => {
    if (user) {
      const path = `users/${user.uid}/customUnits/${id}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    } else {
      const updated = customUnits.filter(u => u.id !== id);
      setCustomUnits(updated);
      localStorage.setItem('land_custom_units', JSON.stringify(updated));
      if (preferredUnitId === id) setPreferredUnitId('shotok');
    }
  };

  const setPreferredUnitId = async (id: string) => {
    setPreferredUnitIdState(id);
    if (user) {
      const path = `users/${user.uid}/settings/preferences`;
      try {
        const snap = await getDoc(doc(db, path));
        const currentData = snap.exists() ? snap.data() : {};
        await setDoc(doc(db, path), { ...currentData, preferredUnitId: id, userId: user.uid });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    } else {
      localStorage.setItem('land_preferred_unit', id);
    }
  };

  const setLabelColor = async (color: string) => {
    setLabelColorState(color);
    if (user) {
      const path = `users/${user.uid}/settings/preferences`;
      try {
        const snap = await getDoc(doc(db, path));
        const currentData = snap.exists() ? snap.data() : {};
        await setDoc(doc(db, path), { ...currentData, labelColor: color, userId: user.uid });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    } else {
      localStorage.setItem('land_label_color', color);
    }
  };

  const addUploadedMap = async (map: Omit<UploadedMap, 'id' | 'timestamp' | 'userId'>) => {
    const timestamp = Date.now();
    if (user) {
      const path = `users/${user.uid}/uploadedMaps`;
      try {
        await addDoc(collection(db, path), {
          ...map,
          timestamp,
          userId: user.uid
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    } else {
      const newMap: UploadedMap = {
        ...map,
        id: `map_${Math.random().toString(36).substr(2, 9)}`,
        timestamp,
        userId: 'anonymous'
      };
      setUploadedMaps(prev => {
        const updated = [newMap, ...prev];
        localStorage.setItem('land_uploaded_maps', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const deleteUploadedMap = async (id: string) => {
    if (user) {
      const path = `users/${user.uid}/uploadedMaps/${id}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    } else {
      setUploadedMaps(prev => {
        const updated = prev.filter(m => m.id !== id);
        localStorage.setItem('land_uploaded_maps', JSON.stringify(updated));
        return updated;
      });
    }
  };

  const allUnits = [...AREA_UNITS, ...customUnits];

  return (
    <MeasurementContext.Provider value={{ 
      measurements, 
      saveMeasurement, 
      deleteMeasurement,
      customUnits,
      addCustomUnit,
      deleteCustomUnit,
      preferredUnitId,
      setPreferredUnitId,
      labelColor,
      setLabelColor,
      allUnits,
      activeImage,
      setActiveImage,
      activeMapPoints,
      setActiveMapPoints,
      activeImagePoints,
      setActiveImagePoints,
      activeMapLayers,
      setActiveMapLayers,
      activeImageLayers,
      setActiveImageLayers,
      pixelsPerFoot,
      setPixelsPerFoot,
      loadMeasurement,
      notification,
      setNotification,
      uploadedMaps,
      addUploadedMap,
      deleteUploadedMap
    }}>
      {children}
    </MeasurementContext.Provider>
  );
}

export function useMeasurements() {
  const context = useContext(MeasurementContext);
  if (context === undefined) {
    throw new Error('useMeasurements must be used within a MeasurementProvider');
  }
  return context;
}
