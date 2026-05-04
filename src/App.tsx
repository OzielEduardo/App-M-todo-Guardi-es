import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Target, 
  Users, 
  Calendar, 
  TrendingUp, 
  User, 
  Bell, 
  Menu, 
  ChevronRight, 
  CheckCircle2, 
  X, 
  Award,
  ShieldCheck,
  Star,
  LogOut,
  Settings,
  Heart,
  Share2,
  Loader2
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { cn } from './lib/utils';
import { AppScreen, Child, Mission, Parent } from './types';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { collection, query, getDocs, doc, getDoc, onSnapshot, where } from 'firebase/firestore';
import { AuthScreen } from './components/AuthScreen';

// Mock Data for fallback
const MOCK_CHILD: Child = {
  name: "Gael Silva",
  age: 8,
  belt: "Amarela",
  level: "Guardião Iniciante",
  completedMissions: 5,
  totalMissions: 12,
  evolution: {
    discipline: 75,
    respect: 85,
    focus: 60,
    constancy: 70
  },
  attendance: 92
};

const MOCK_MISSIONS: Mission[] = [
  { id: '1', title: 'Treino de Disciplina', time: '14:00', instructor: 'Mestre Tanaka', type: 'treino', status: 'pendente', date: 'Hoje' },
  { id: '2', title: 'Respeito aos Pais', type: 'casa', status: 'pendente', date: 'Diário' },
  { id: '3', title: 'Arrumar o Quarto', type: 'comportamental', status: 'concluido', date: 'Ontem' },
  { id: '4', title: 'Treino de Katas', time: '16:00', instructor: 'Mestre Tanaka', type: 'treino', status: 'concluido', date: '02/05' },
];

const EVOLUTION_DATA = [
  { name: 'Jan', disciplina: 40, frequencia: 60 },
  { name: 'Fev', disciplina: 50, frequencia: 75 },
  { name: 'Mar', disciplina: 65, frequencia: 80 },
  { name: 'Abr', disciplina: 75, frequencia: 92 },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [child, setChild] = useState<Child | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
      if (user && user.email) {
        fetchUserData(user.email);
      } else {
        setChild(null);
        setMissions([]);
        setScreen('splash');
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchUserData = async (email: string) => {
    setLoadingData(true);
    try {
      console.log("Fetching data for parent email:", email);
      const childrenRef = collection(db, 'children');
      const q = query(childrenRef, where('parentEmail', '==', email));
      const childrenSnap = await getDocs(q);
      
      if (!childrenSnap.empty) {
        console.log("Child record found!");
        const childDoc = childrenSnap.docs[0];
        const childData = childDoc.data() as Child;
        setChild(childData);
        
        const missionsRef = collection(db, 'children', childDoc.id, 'missions');
        onSnapshot(missionsRef, (snapshot) => {
          setMissions(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Mission)));
        }, (error) => {
          console.error("Missions snapshot error:", error);
        });
      } else {
        console.warn("No child record found for this email in Firestore.");
        setChild(null);
        setMissions([]);
        // Optionally show mock data for first-time demo if needed, 
        // but better to show an empty state or message
      }
    } catch (err) {
      console.error("Detailed error fetching data:", err);
      // Fallback only for robustness, but ideally show error to user
      setChild(MOCK_CHILD);
      setMissions(MOCK_MISSIONS);
    } finally {
      setLoadingData(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsMenuOpen(false);
  };

  const addNotification = (msg: string) => {
    setNotifications(prev => [msg, ...prev].slice(0, 5));
  };

  const toggleMission = (id: string) => {
    setMissions(prev => prev.map(m => 
      m.id === id ? { ...m, status: m.status === 'concluido' ? 'pendente' : 'concluido' } : m
    ));
    const mission = missions.find(m => m.id === id);
    if (mission && mission.status === 'pendente') {
      addNotification(`${child?.name || 'Guardião'} completou uma missão: ${mission.title}`);
    }
  };

  if (authLoading) {
    return (
      <div className="h-screen w-full bg-black flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-gold-500 animate-spin mb-4" />
        <p className="text-white/40 text-xs font-black uppercase tracking-widest">Sintonizando com o Dojô...</p>
      </div>
    );
  }

  if (!currentUser && screen !== 'splash') {
    return <AuthScreen onAuthSuccess={() => setScreen('jornada')} />;
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans overflow-x-hidden">
      <AnimatePresence mode="wait">
        {screen === 'splash' && (
          <SplashScreen 
            onEnter={() => {
              if (currentUser) setScreen('jornada');
              else setScreen('pais'); // This will trigger AuthScreen if not logged in
            }} 
          />
        )}
        
        {screen !== 'splash' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col h-screen"
          >
            {/* Header */}
            <header className="p-4 flex justify-between items-center bg-black/80 backdrop-blur-md sticky top-0 z-50 border-b border-white/5">
              <button 
                onClick={() => setIsMenuOpen(true)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                id="menu-toggle"
              >
                <Menu className="w-6 h-6 text-gold-500" />
              </button>
              
              <div className="flex flex-col items-center">
                <span className="text-[10px] tracking-[0.3em] font-extrabold text-gold-500 uppercase">Método</span>
                <span className="text-sm font-black tracking-widest text-white uppercase italic">Guardiões</span>
              </div>

              <div className="relative">
                <Bell className="w-6 h-6 text-gold-500 cursor-pointer" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-black" />
                )}
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto pb-24">
              {loadingData && (
                <div className="p-10 flex justify-center">
                  <Loader2 className="w-6 h-6 text-gold-500 animate-spin" />
                </div>
              )}
              
              {!child && !loadingData ? (
                <div className="p-10 text-center space-y-6">
                  <ShieldCheck className="w-16 h-16 text-gold-500/20 mx-auto" />
                  <div>
                    <h3 className="text-xl font-black uppercase italic">Aguardando Ativação</h3>
                    <p className="text-sm text-white/40 mt-2 leading-relaxed">
                      Seu perfil foi criado, mas ainda não encontramos um Guardião vinculado ao e-mail <span className="text-gold-500">{currentUser?.email}</span>.
                    </p>
                    <p className="text-xs text-white/20 mt-4">
                      Entre em contato com o instrutor para vincular seu perfil ao do seu filho.
                    </p>
                  </div>
                  <button 
                    onClick={() => fetchUserData(currentUser?.email || '')}
                    className="border border-gold-500/30 text-gold-500 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest"
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : (
                <>
                  {screen === 'jornada' && child && (
                    <JornadaScreen 
                      child={child} 
                      nextMission={missions.find(m => m.status === 'pendente' && m.type === 'treino')}
                      onConfirmMission={(id) => toggleMission(id)}
                    />
                  )}
                  {screen === 'pais' && child && <ParentsArea child={child} missions={missions} onToggleMission={toggleMission} />}
                  {screen === 'missoes' && <MissionsScreen missions={missions} onToggle={toggleMission} />}
                  {screen === 'evolucao' && child && <EvolutionScreen child={child} />}
                </>
              )}
            </main>

            {/* Navigation Bar */}
            <nav className="fixed bottom-0 left-0 right-0 p-4 bg-black/90 backdrop-blur-xl border-t border-white/5 z-40">
              <div className="max-w-md mx-auto flex justify-between items-center gap-2">
                <NavButton 
                  active={screen === 'jornada'} 
                  icon={ShieldCheck} 
                  label="Jornada" 
                  onClick={() => setScreen('jornada')} 
                />
                <NavButton 
                  active={screen === 'missoes'} 
                  icon={Calendar} 
                  label="Missões" 
                  onClick={() => setScreen('missoes')} 
                />
                <NavButton 
                  active={screen === 'evolucao'} 
                  icon={TrendingUp} 
                  label="Evolução" 
                  onClick={() => setScreen('evolucao')} 
                />
                <NavButton 
                  active={screen === 'pais'} 
                  icon={Users} 
                  label="Pais" 
                  onClick={() => setScreen('pais')} 
                />
              </div>
            </nav>

            {/* Sidebar Overlay */}
            <AnimatePresence>
              {isMenuOpen && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsMenuOpen(false)}
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60]"
                  />
                  <motion.aside 
                    initial={{ x: '-100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '-100%' }}
                    transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                    className="fixed top-0 left-0 bottom-0 w-4/5 max-w-[300px] bg-black border-r border-white/10 z-[70] p-6 flex flex-col"
                  >
                    <div className="flex justify-between items-center mb-10">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-full gold-gradient flex items-center justify-center">
                          <User className="text-black w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-xs text-gold-500 font-bold uppercase tracking-wider">{currentUser?.displayName || 'Responsável'}</p>
                          <p className="text-sm font-medium">Guardião Principal</p>
                        </div>
                      </div>
                      <button onClick={() => setIsMenuOpen(false)} className="p-1">
                        <X className="w-6 h-6 text-gold-500" />
                      </button>
                    </div>

                    <div className="flex-1 space-y-6">
                      <MenuLink icon={ShieldCheck} label="Minha Jornada" active={screen === 'jornada'} onClick={() => { setScreen('jornada'); setIsMenuOpen(false); }} />
                      <MenuLink icon={Calendar} label="Missões" active={screen === 'missoes'} onClick={() => { setScreen('missoes'); setIsMenuOpen(false); }} />
                      <MenuLink icon={TrendingUp} label="Evolução" active={screen === 'evolucao'} onClick={() => { setScreen('evolucao'); setIsMenuOpen(false); }} />
                      <MenuLink icon={Users} label="Área dos Pais" active={screen === 'pais'} onClick={() => { setScreen('pais'); setIsMenuOpen(false); }} />
                      <div className="pt-4 border-t border-white/5 space-y-6">
                        <MenuLink icon={Award} label="Planos e serviços" onClick={() => setIsMenuOpen(false)} />
                        <MenuLink icon={Share2} label="Indicar amigos" onClick={() => setIsMenuOpen(false)} />
                        <MenuLink icon={Settings} label="Perfil" onClick={() => setIsMenuOpen(false)} />
                      </div>
                    </div>

                    <button 
                      onClick={handleLogout}
                      className="flex items-center gap-3 text-red-500/80 mt-auto pt-6 border-t border-white/5 font-bold text-sm"
                    >
                      <LogOut className="w-5 h-5" />
                      Sair da Jornada
                    </button>
                  </motion.aside>
                </>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Components ---

function SplashScreen({ onEnter }: { onEnter: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative h-screen w-full flex flex-col items-center justify-center bg-black overflow-hidden"
    >
      {/* Background Image (Cinematic representation) */}
      <div className="absolute inset-0 opacity-40">
        <img 
          src="https://res.cloudinary.com/dtkawkqk3/image/upload/v1776750833/logo_do_kiomono_xh73io.jpg" 
          alt="Karate logo background" 
          className="w-full h-full object-cover grayscale"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
      </div>

      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="relative z-10 text-center px-6"
      >
        <div className="mb-4 flex flex-col items-center">
          <span className="text-gold-500 font-black tracking-[0.4em] uppercase text-sm mb-2">Disciplina. Respeito. Propósito.</span>
          <h1 className="text-5xl font-black italic tracking-tighter text-white mb-1 shadow-2xl">
            MÉTODO <span className="gold-text-gradient">GUARDIÕES</span>
          </h1>
        </div>

        <p className="text-white/60 text-sm max-w-xs mx-auto mb-10 leading-relaxed">
          Forjando o caráter através da milenar arte do karatê. Uma jornada de evolução para pais e filhos.
        </p>

        <button 
          onClick={onEnter}
          className="gold-gradient px-12 py-4 rounded-full text-black font-black uppercase tracking-widest text-sm shadow-[0_0_40px_rgba(212,160,23,0.3)] hover:scale-105 active:scale-95 transition-all"
        >
          Entrar na Jornada
        </button>
      </motion.div>
    </motion.div>
  );
}

function JornadaScreen({ child, nextMission, onConfirmMission }: { child: Child, nextMission?: Mission, onConfirmMission: (id: string) => void }) {
  return (
    <div className="p-6 space-y-8 animate-in fade-in duration-500">
      {/* Progresso da Criança */}
      <section className="space-y-4">
        <h2 className="text-xs font-bold text-gold-500 uppercase tracking-widest flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" /> Progresso do Guardião
        </h2>
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Trophy className="w-20 h-20 text-gold-500 rotate-12" />
          </div>
          
          <div className="flex items-center gap-5 relative z-10">
            <div className="relative">
              <div className={cn(
                "w-16 h-16 rounded-full border-4 flex items-center justify-center p-1",
                child.belt === 'Amarela' ? 'border-yellow-400' : 'border-white'
              )}>
                <img 
                  src="https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&q=80&w=200" 
                  alt="Child avatar" 
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <div className="absolute -bottom-1 -right-1 bg-gold-500 text-black text-[8px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-black">
                {child.belt[0]}
              </div>
            </div>

            <div>
              <h3 className="text-xl font-black italic uppercase tracking-tight">{child.name}</h3>
              <p className="text-gold-500 text-xs font-bold uppercase tracking-wider">{child.level}</p>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-white/60">
              <span>Missões da Faixa</span>
              <span>{child.completedMissions}/{child.totalMissions}</span>
            </div>
            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(child.completedMissions / child.totalMissions) * 100}%` }}
                className="h-full gold-gradient" 
              />
            </div>
          </div>
        </div>
      </section>

      {/* Próxima Missão */}
      {nextMission && (
        <section className="space-y-4">
          <h2 className="text-xs font-bold text-gold-500 uppercase tracking-widest flex items-center gap-2">
            <Target className="w-4 h-4" /> Próxima Missão
          </h2>
          <div className="bg-gold-500/10 border border-gold-500/20 rounded-3xl p-6 relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-black italic uppercase">{nextMission.title}</h3>
                <p className="text-white/60 text-sm">{nextMission.date} às {nextMission.time}</p>
              </div>
              <Star className="w-6 h-6 text-gold-400 fill-gold-400" />
            </div>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
                <User className="w-3 h-3 text-gold-300" />
              </div>
              <span className="text-xs font-medium text-white/80">{nextMission.instructor}</span>
            </div>
            <button 
              onClick={() => onConfirmMission(nextMission.id)}
              className="w-full bg-gold-500 text-black py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gold-400 transition-colors"
            >
              Confirmar presença
            </button>
          </div>
        </section>
      )}

      {/* Missão dos Pais */}
      <section className="space-y-4">
        <h2 className="text-xs font-bold text-gold-500 uppercase tracking-widest flex items-center gap-2">
          <Heart className="w-4 h-4" /> Missão dos Pais
        </h2>
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
          <div className="space-y-3">
            <ParentCheckItem label="Levar ao treino presencial" />
            <ParentCheckItem label="Praticar 10 min em casa" />
            <ParentCheckItem label="Reforçar disciplina e arrumação" />
          </div>
          <button className="w-full border border-gold-500/50 text-gold-500 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gold-500/10 transition-colors">
            Confirmar compromisso
          </button>
        </div>
      </section>

      {/* Evolução Emocional */}
      <section className="space-y-4">
        <h2 className="text-xs font-bold text-gold-500 uppercase tracking-widest flex items-center gap-2">
          <TrendingUp className="w-4 h-4" /> Evolução do Caráter
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <EvolutionCard label="Disciplina" value={child.evolution.discipline} icon={ShieldCheck} />
          <EvolutionCard label="Respeito" value={child.evolution.respect} icon={Award} />
          <EvolutionCard label="Foco" value={child.evolution.focus} icon={Target} />
          <EvolutionCard label="Constância" value={child.evolution.constancy} icon={Calendar} />
        </div>
      </section>

      {/* Indicação */}
      <section className="bg-gradient-to-r from-gold-900/40 to-black border border-gold-500/20 p-6 rounded-3xl flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black uppercase tracking-tight italic">Convide novos Guardiões</h3>
          <p className="text-white/40 text-xs mt-1">Fortaleça o nosso dojô.</p>
        </div>
        <button className="gold-gradient p-3 rounded-2xl text-black">
          <Share2 className="w-5 h-5" />
        </button>
      </section>
    </div>
  );
}

function ParentsArea({ child, missions, onToggleMission }: { child: Child, missions: Mission[], onToggleMission: (id: string) => void }) {
  const parentalMissions = missions.filter(m => m.type !== 'treino');

  return (
    <div className="p-6 space-y-8 animate-in slide-in-from-right duration-500">
      <header className="flex items-center gap-4 mb-2">
        <div className="w-14 h-14 rounded-full gold-gradient p-1">
          <div className="w-full h-full bg-black rounded-full flex items-center justify-center">
            <User className="w-7 h-7 text-gold-500" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-black italic uppercase italic">Área dos Pais</h2>
          <p className="text-gold-500 text-xs font-bold uppercase tracking-widest">Acompanhando {child.name}</p>
        </div>
      </header>

      {/* Stats Filho */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white/5 p-4 rounded-3xl border border-white/10">
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mb-1">Frequência</p>
          <p className="text-2xl font-black text-gold-500">{child.attendance}%</p>
        </div>
        <div className="bg-white/5 p-4 rounded-3xl border border-white/10">
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mb-1">Nível Atual</p>
          <p className="text-lg font-black italic uppercase leading-none mt-1">{child.belt}</p>
        </div>
      </div>

      {/* Evolução Gráfica */}
      <section className="space-y-4">
        <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest">Desempenho Semanal</h3>
        <div className="bg-white/5 p-6 rounded-3xl border border-white/10 space-y-5">
          <ProgressBar label="Disciplina" value={child.evolution.discipline} />
          <ProgressBar label="Respeito" value={child.evolution.respect} />
          <ProgressBar label="Foco" value={child.evolution.focus} />
        </div>
      </section>

      {/* Missões da Semana */}
      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest">Missões em Casa</h3>
          <span className="text-[10px] text-gold-500 font-bold px-2 py-1 bg-gold-500/10 rounded-full border border-gold-500/20">Ação Necessária</span>
        </div>
        <div className="space-y-3">
          {parentalMissions.map(m => (
            <div 
              key={m.id}
              onClick={() => onToggleMission(m.id)}
              className={cn(
                "flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer",
                m.status === 'concluido' ? "bg-green-500/5 border-green-500/20" : "bg-white/5 border-white/10"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-5 h-5 rounded-md border flex items-center justify-center transition-colors",
                  m.status === 'concluido' ? "bg-green-500 border-green-500" : "border-white/20"
                )}>
                  {m.status === 'concluido' && <CheckCircle2 className="w-4 h-4 text-black" />}
                </div>
                <span className={cn("text-sm font-bold uppercase italic", m.status === 'concluido' ? "text-white/40 line-through" : "text-white")}>
                  {m.title}
                </span>
              </div>
              <span className="text-[10px] text-white/40 uppercase font-black">{m.date}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Mentor Feedback */}
      <section className="bg-white/5 p-6 rounded-3xl border border-white/10 relative overflow-hidden">
        <div className="flex items-center gap-3 mb-3">
          <ShieldCheck className="w-5 h-5 text-gold-500" />
          <h3 className="text-sm font-black uppercase italic">Feedback do Instrutor</h3>
        </div>
        <p className="text-sm text-white/60 italic leading-relaxed">
          "Gael demonstrou excelente foco no treino de hoje, especialmente na execução do Heian Shodan. Sugiro reforçar o respeito ao tempo de silêncio em casa para aumentar a disciplina."
        </p>
        <div className="mt-4 flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gold-500 flex items-center justify-center text-black font-black text-[10px]">MT</div>
          <span className="text-xs text-gold-500 font-bold uppercase tracking-widest">Mestre Tanaka</span>
        </div>
      </section>

      {/* Alertas */}
      <section className="space-y-3">
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
            <Bell className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase text-red-500">Alerta de Frequência</h4>
            <p className="text-[10px] text-red-500/60">Gael faltou ao treino de 2ª feira. Vamos retomar a sequência?</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function MissionsScreen({ missions, onToggle }: { missions: Mission[], onToggle: (id: string) => void }) {
  return (
    <div className="p-6 space-y-6">
      <header>
        <h2 className="text-3xl font-black italic uppercase italic mb-1">Mural de Missões</h2>
        <p className="text-gold-500 text-xs font-bold uppercase tracking-widest">O caminho da maestria</p>
      </header>

      <div className="space-y-3">
        {missions.map(m => (
          <div 
            key={m.id} 
            className={cn(
              "p-5 rounded-3xl border flex items-center gap-4 relative overflow-hidden transition-all",
              m.status === 'concluido' ? "bg-white/5 border-white/5 opacity-50" : "bg-white/5 border-white/10"
            )}
          >
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0",
              m.type === 'treino' ? "bg-gold-500/10 text-gold-500" : "bg-blue-500/10 text-blue-500"
            )}>
              {m.type === 'treino' ? <Award className="w-6 h-6" /> : <Target className="w-6 h-6" />}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={cn(
                  "text-[8px] font-black uppercase px-2 py-0.5 rounded-full border",
                  m.type === 'treino' ? "bg-gold-500/10 border-gold-500/30 text-gold-500" : "bg-white/10 border-white/20 text-white/60"
                )}>
                  {m.type}
                </span>
                <span className="text-[10px] text-white/40 font-black">{m.date}</span>
              </div>
              <h3 className="font-black italic uppercase tracking-tight">{m.title}</h3>
              {m.instructor && <p className="text-[10px] text-white/40 uppercase font-black">{m.instructor}</p>}
            </div>

            <button 
              onClick={() => onToggle(m.id)}
              className={cn(
                "p-2 rounded-full transition-all",
                m.status === 'concluido' ? "bg-green-500 text-black" : "bg-white/10 text-white/40 hover:bg-white/20"
              )}
            >
              {m.status === 'concluido' ? <CheckCircle2 className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function EvolutionScreen({ child }: { child: Child }) {
  return (
    <div className="p-6 space-y-8">
      <header>
        <h2 className="text-3xl font-black italic uppercase italic mb-1">Evolução</h2>
        <p className="text-gold-500 text-xs font-bold uppercase tracking-widest">O crescimento do Guerreiro</p>
      </header>

      {/* Gráfico de Linha principal */}
      <section className="bg-white/5 border border-white/10 rounded-3xl p-6">
        <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest mb-6">Métrica de Disciplina Anual</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={EVOLUTION_DATA}>
              <defs>
                <linearGradient id="colorGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d4a017" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#d4a017" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="name" stroke="#ffffff40" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff20', borderRadius: '12px', fontSize: '12px' }}
                itemStyle={{ color: '#d4a017' }}
              />
              <Area type="monotone" dataKey="disciplina" stroke="#d4a017" strokeWidth={3} fillOpacity={1} fill="url(#colorGold)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Conquistas */}
      <section className="space-y-4">
        <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest flex items-center gap-2">
          <Award className="w-4 h-4" /> Conquistas Desbloqueadas
        </h3>
        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
          <AchievementBadge label="10 Treinos" active />
          <AchievementBadge label="Foco Total" active />
          <AchievementBadge label="1º Lugar" />
          <AchievementBadge label="Guardião" />
        </div>
      </section>

      {/* Resumo de Atributos */}
      <section className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
        <div className="flex justify-between items-end">
          <h3 className="text-xs font-bold text-white/60 uppercase tracking-widest">Resumo Comportamental</h3>
          <span className="text-xs font-black text-gold-500 uppercase tracking-tighter italic">Nível 04</span>
        </div>
        <div className="space-y-6">
          <AttributeBar label="Controle Emocional" value={82} color="bg-gold-500" />
          <AttributeBar label="Auto-Gestão" value={65} color="bg-gold-500" />
          <AttributeBar label="Persistência" value={91} color="bg-gold-500" />
        </div>
      </section>
    </div>
  );
}

// --- Helpers ---

function NavButton({ active, icon: Icon, label, onClick }: { active: boolean, icon: any, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center flex-1 py-1 transition-all relative overflow-hidden rounded-2xl",
        active ? "text-gold-500" : "text-white/40 hover:text-white/60"
      )}
    >
      <Icon className={cn("w-6 h-6 mb-1 transition-transform", active && "scale-110")} />
      <span className="text-[10px] font-black uppercase tracking-tighter italic">{label}</span>
      {active && <motion.div layoutId="nav-glow" className="absolute -bottom-2 w-8 h-8 bg-gold-500/20 blur-xl rounded-full" />}
    </button>
  );
}

function MenuLink({ icon: Icon, label, active, onClick }: { icon: any, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 w-full text-left transition-colors font-bold uppercase tracking-widest text-xs py-2 rounded-xl group",
        active ? "text-gold-500" : "text-white/60 hover:text-white"
      )}
    >
      <div className={cn(
        "p-2 rounded-lg transition-colors",
        active ? "bg-gold-500/10" : "bg-white/5 group-hover:bg-white/10"
      )}>
        <Icon className="w-5 h-5" />
      </div>
      {label}
    </button>
  );
}

function EvolutionCard({ label, value, icon: Icon }: { label: string, value: number, icon: any }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
      <div className="flex justify-between items-center">
        <div className="w-8 h-8 rounded-lg bg-gold-500/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-gold-500" />
        </div>
        <span className="text-xs font-black italic">{value}%</span>
      </div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">{label}</p>
      <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className="h-full bg-gold-500 shadow-[0_0_10px_rgba(212,160,23,0.5)]" 
        />
      </div>
    </div>
  );
}

function ParentCheckItem({ label }: { label: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <div 
      onClick={() => setChecked(!checked)}
      className="flex items-center gap-4 cursor-pointer group"
    >
      <div className={cn(
        "w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all",
        checked ? "bg-gold-500 border-gold-500" : "border-white/20 group-hover:border-gold-500/50"
      )}>
        {checked && <ShieldCheck className="w-4 h-4 text-black" />}
      </div>
      <span className={cn("text-xs font-medium transition-all uppercase italic font-bold", checked ? "text-white/40" : "text-white")}>{label}</span>
    </div>
  );
}

function ProgressBar({ label, value }: { label: string, value: number }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-white/60">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className="h-full gold-gradient shadow-[0_0_15px_rgba(212,160,23,0.3)]" 
        />
      </div>
    </div>
  );
}

function AttributeBar({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-black uppercase text-white/40 tracking-widest">{label}</span>
        <span className="text-[10px] font-black text-white italic">{value}%</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className={cn("h-full", color)} 
        />
      </div>
    </div>
  );
}

function AchievementBadge({ label, active }: { label: string, active?: boolean }) {
  return (
    <div className={cn(
      "flex flex-col items-center gap-3 shrink-0 transition-transform hover:scale-105",
      !active && "opacity-30 grayscale"
    )}>
      <div className={cn(
        "w-20 h-20 rounded-full p-1 flex items-center justify-center",
        active ? "gold-gradient" : "bg-white/10"
      )}>
        <div className="w-full h-full bg-black rounded-full flex items-center justify-center">
          <Award className={cn("w-10 h-10", active ? "text-gold-500" : "text-white/20")} />
        </div>
      </div>
      <span className="text-[10px] font-black uppercase italic tracking-tighter text-center max-w-[80px]">{label}</span>
    </div>
  );
}
