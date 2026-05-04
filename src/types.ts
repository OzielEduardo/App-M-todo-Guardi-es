export interface Mission {
  id: string;
  title: string;
  time?: string;
  instructor?: string;
  type: 'treino' | 'casa' | 'comportamental';
  status: 'pendente' | 'concluido';
  date: string;
}

export interface Child {
  name: string;
  age: number;
  belt: string;
  level: string;
  completedMissions: number;
  totalMissions: number;
  evolution: {
    discipline: number;
    respect: number;
    focus: number;
    constancy: number;
  };
  attendance: number;
}

export interface Parent {
  name: string;
  email: string;
  phone: string;
}

export type AppScreen = 'splash' | 'jornada' | 'pais' | 'missoes' | 'evolucao';
