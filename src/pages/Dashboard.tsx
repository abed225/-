import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Users, UserPlus, Baby, HeartPulse, ShieldAlert, Activity } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalFamilies: 0,
    totalIndividuals: 0,
    males: 0,
    females: 0,
    childrenUnder2: 0,
    elderlyOver50: 0,
    chronicDiseases: 0,
    injured: 0,
  });

  useEffect(() => {
    const q = query(collection(db, 'families'), where('status', '==', 'accepted'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let totalInd = 0;
      let m = 0;
      let f = 0;
      let c = 0;
      let e = 0;
      let cd = 0;
      let i = 0;

      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        totalInd += data.memberCount || 0;
        m += data.males || 0;
        f += data.females || 0;
        c += data.childrenUnder2 || 0;
        e += data.elderlyOver50 || 0;
        cd += data.chronicDiseases || 0;
        i += data.injured || 0;
      });

      setStats({
        totalFamilies: snapshot.size,
        totalIndividuals: totalInd,
        males: m,
        females: f,
        childrenUnder2: c,
        elderlyOver50: e,
        chronicDiseases: cd,
        injured: i,
      });
    });

    return () => unsubscribe();
  }, []);

  const statCards = [
    { title: 'إجمالي العائلات', value: stats.totalFamilies, icon: Users, color: 'from-blue-500 to-blue-600', emoji: '👨‍👩‍👧‍👦' },
    { title: 'إجمالي الأفراد', value: stats.totalIndividuals, icon: UserPlus, color: 'from-teal-500 to-teal-600', emoji: '👥' },
    { title: 'الذكور', value: stats.males, icon: Activity, color: 'from-indigo-500 to-indigo-600', emoji: '👨' },
    { title: 'الإناث', value: stats.females, icon: Activity, color: 'from-pink-500 to-pink-600', emoji: '👩' },
    { title: 'أطفال أقل من عامين', value: stats.childrenUnder2, icon: Baby, color: 'from-yellow-400 to-yellow-500', emoji: '👶' },
    { title: 'كبار السن فوق 50', value: stats.elderlyOver50, icon: ShieldAlert, color: 'from-purple-500 to-purple-600', emoji: '👴' },
    { title: 'أمراض مزمنة', value: stats.chronicDiseases, icon: HeartPulse, color: 'from-red-500 to-red-600', emoji: '❤️‍🩹' },
    { title: 'المصابين', value: stats.injured, icon: ShieldAlert, color: 'from-orange-500 to-orange-600', emoji: '🤕' },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">لوحة التحكم 📊</h1>
        <p className="text-sm text-gray-500">تحديث مباشر للإحصائيات</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div 
            key={index} 
            className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 transform hover:-translate-y-1"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">{stat.title}</p>
                <h3 className="text-3xl font-bold text-gray-900">{stat.value.toLocaleString()}</h3>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-white shadow-lg`}>
                <span className="text-2xl">{stat.emoji}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
