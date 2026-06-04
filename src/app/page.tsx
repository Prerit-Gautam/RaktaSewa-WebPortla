'use client';

import { useState, useEffect } from 'react';
import { Droplet, Activity, LogOut, Plus, Minus, Search, Settings, Building } from 'lucide-react';

interface BloodStock {
  bloodtype: string;
  quantity: number;
}

interface BloodBank {
  blood_bank_id: string;
  name: string;
  address: string;
  contact: string;
  email: string;
}

export default function AdminPanel() {
  const [bank, setBank] = useState<BloodBank | null>(null);
  const [inventory, setInventory] = useState<BloodStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const bankId = 'AAA'; // Hardcoded for this requirement

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch(`/api/inventory?bankId=${bankId}`);
      if (res.ok) {
        const data = await res.json();
        setBank(data.bank);
        // Ensure all blood types exist
        const allTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
        const formattedInventory = allTypes.map(type => {
          const found = data.inventory.find((i: any) => i.bloodtype === type);
          return {
            bloodtype: type,
            quantity: found ? found.quantity : 0
          };
        });
        setInventory(formattedInventory);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = (bloodtype: string, newQuantity: number) => {
    if (newQuantity < 0) return;
    
    // Optimistic local update
    setInventory(prev => prev.map(item => 
      item.bloodtype === bloodtype ? { ...item, quantity: newQuantity } : item
    ));
    setHasChanges(true);
  };

  const saveChanges = async () => {
    if (!hasChanges) return;
    
    setSaving(true);
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          bankId,
          updates: inventory
        })
      });
      
      if (res.ok) {
        setHasChanges(false);
      } else {
        console.error("Failed to save changes");
      }
    } catch (error) {
      console.error("Failed to update stock", error);
    } finally {
      setSaving(false);
    }
  };

  const totalUnits = inventory.reduce((acc, curr) => acc + curr.quantity, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="animate-spin text-rose-600">
          <Activity size={48} />
        </div>
      </div>
    );
  }

  const filteredInventory = inventory.filter(i => i.bloodtype.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-slate-900 text-slate-50 font-sans selection:bg-rose-500 selection:text-white">
      {/* Sidebar / Navigation */}
      <nav className="fixed top-0 left-0 w-64 h-full glass-card border-r border-slate-700/50 hidden md:flex flex-col z-20">
        <div className="p-6 flex items-center gap-3 border-b border-slate-700/50">
          <div className="bg-rose-600 p-2 rounded-xl">
            <Droplet size={24} className="text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">RaktaSewa</span>
        </div>
        
        <div className="flex-1 py-8 px-4 flex flex-col gap-2">
          <NavItem active icon={<Activity size={20} />} label="Dashboard" />
          <NavItem icon={<Building size={20} />} label="My Bank Info" />
          <NavItem icon={<Settings size={20} />} label="Settings" />
        </div>
        
        <div className="p-4 mt-auto border-t border-slate-700/50">
          <button className="flex items-center gap-3 text-slate-400 hover:text-white w-full p-3 rounded-xl hover:bg-slate-800/50 transition-colors">
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="md:ml-64 p-6 lg:p-10">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">Inventory Overview</h1>
            <p className="text-slate-400">Welcome back, {bank?.name || 'Blood Bank'}. Here is your live stock.</p>
          </div>
          
          <div className="glass-card px-6 py-4 rounded-2xl flex items-center gap-4">
            <div className="bg-rose-500/20 p-3 rounded-full">
              <Droplet size={24} className="text-rose-500" />
            </div>
            <div>
              <p className="text-sm text-slate-400 font-medium uppercase tracking-wider">Total Units</p>
              <p className="text-3xl font-bold text-white">{totalUnits}</p>
            </div>
          </div>
        </header>

        {/* Controls */}
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full max-w-md">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-500" />
            </div>
            <input 
              type="text" 
              placeholder="Search blood type..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
            />
          </div>
          
          <button 
            onClick={saveChanges}
            disabled={!hasChanges || saving}
            className={`px-6 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2
              ${hasChanges 
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/50' 
                : 'bg-slate-800 text-slate-500 cursor-not-allowed shadow-none border border-slate-700'
              }`}
          >
            {saving ? (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-white/20 border-t-white rounded-full"></div>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>

        {/* Inventory Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredInventory.map((item) => (
            <div 
              key={item.bloodtype} 
              className="glass-card rounded-3xl p-6 relative overflow-hidden group hover:border-rose-500/30 transition-colors"
            >
              <div className="absolute -right-6 -top-6 opacity-5 group-hover:opacity-10 transition-opacity">
                <Droplet size={120} />
              </div>
              
              <div className="flex justify-between items-start mb-8 relative z-10">
                <div>
                  <h2 className="text-4xl font-black text-white">{item.bloodtype}</h2>
                  <p className="text-slate-400 mt-1 font-medium">Blood Group</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                  item.quantity < 10 
                    ? 'bg-rose-500/20 text-rose-400' 
                    : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {item.quantity < 10 ? 'LOW STOCK' : 'HEALTHY'}
                </div>
              </div>
              
              <div className="flex items-center justify-between relative z-10">
                <div className="flex flex-col">
                  <span className="text-sm text-slate-400">Available</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-white">{item.quantity}</span>
                    <span className="text-slate-500 text-sm">units</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700/50">
                  <button 
                    onClick={() => updateQuantity(item.bloodtype, item.quantity - 1)}
                    disabled={item.quantity <= 0 || saving}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-700 hover:bg-rose-500/20 hover:text-rose-400 text-slate-300 disabled:opacity-50 disabled:hover:bg-slate-700 disabled:hover:text-slate-300 transition-colors"
                  >
                    <Minus size={18} />
                  </button>
                  <button 
                    onClick={() => updateQuantity(item.bloodtype, item.quantity + 1)}
                    disabled={saving}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-700 hover:bg-emerald-500/20 hover:text-emerald-400 text-slate-300 disabled:opacity-50 transition-colors"
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <button className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all ${
      active 
        ? 'bg-gradient-to-r from-rose-500/20 to-transparent text-rose-400 border-l-2 border-rose-500' 
        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
    }`}>
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}
