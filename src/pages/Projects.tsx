import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useForm } from 'react-hook-form';
import { Package, Plus, Calendar, Users, Activity, CheckCircle, QrCode, ArrowRight, Search } from 'lucide-react';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function Projects() {
  const [projects, setProjects] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [beneficiaries, setBeneficiaries] = useState<any[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [searchId, setSearchId] = useState('');
  
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    const q = query(collection(db, 'projects'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setProjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      const q = query(collection(db, `projects/${selectedProject.id}/beneficiaries`));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        setBeneficiaries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      });
      return () => unsubscribe();
    }
  }, [selectedProject]);

  useEffect(() => {
    if (isScanning) {
      const scanner = new Html5QrcodeScanner('reader', { qrbox: { width: 250, height: 250 }, fps: 5 }, false);
      scanner.render(
        (decodedText) => {
          scanner.clear();
          setIsScanning(false);
          handleAddBeneficiary(decodedText);
        },
        (error) => {
          // ignore background scan errors
        }
      );
      return () => {
        scanner.clear().catch(console.error);
      };
    }
  }, [isScanning]);

  const handleAddProject = async (data: any) => {
    try {
      await addDoc(collection(db, 'projects'), {
        ...data,
        targetBeneficiaries: Number(data.targetBeneficiaries),
        createdAt: serverTimestamp(),
      });
      reset();
      setIsAdding(false);
      alert('تم إضافة المشروع بنجاح!');
    } catch (error) {
      console.error('Error adding project:', error);
      alert('حدث خطأ أثناء الإضافة');
    }
  };

  const handleAddBeneficiary = async (familyId: string) => {
    if (!selectedProject) return;
    
    try {
      // Check if family exists
      const familyDoc = await getDoc(doc(db, 'families', familyId));
      if (!familyDoc.exists()) {
        alert('لم يتم العثور على عائلة بهذا المعرف');
        return;
      }

      const familyData = familyDoc.data();

      // Check if already added
      if (beneficiaries.some(b => b.familyId === familyId)) {
        alert('تم تسجيل هذه العائلة مسبقاً في هذا المشروع');
        return;
      }

      await addDoc(collection(db, `projects/${selectedProject.id}/beneficiaries`), {
        familyId,
        headName: familyData.headName,
        idNumber: familyData.idNumber,
        memberCount: familyData.memberCount,
        receivedAt: serverTimestamp()
      });
      
      setSearchId('');
      alert('تم تسجيل المستفيد بنجاح!');
    } catch (error) {
      console.error('Error adding beneficiary:', error);
      alert('حدث خطأ أثناء تسجيل المستفيد');
    }
  };

  const projectTypes = ["سلال غذائية", "مساعدات نقدية", "ملابس", "أدوية", "مواد تنظيف", "بطانيات", "أخرى"];

  const stats = {
    total: projects.length,
    active: projects.filter(p => p.status === 'جاري').length,
    completed: projects.filter(p => p.status === 'مكتمل').length,
  };

  if (selectedProject) {
    return (
      <div className="space-y-6" dir="rtl">
        <div className="flex items-center gap-4">
          <button onClick={() => setSelectedProject(null)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <ArrowRight size={24} />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{selectedProject.name}</h1>
            <p className="text-sm text-gray-500">سجل المستفيدين من المشروع</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center"><Users size={24} /></div>
            <div><p className="text-sm text-gray-500">المستفيدين المسجلين</p><p className="text-2xl font-bold">{beneficiaries.length} / {selectedProject.targetBeneficiaries}</p></div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold mb-4">تسجيل مستفيد جديد</h2>
          
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 flex gap-2">
              <input 
                type="text" 
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="أدخل معرف العائلة (ID)..." 
                className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button 
                onClick={() => handleAddBeneficiary(searchId)}
                className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Plus size={20} /> إضافة
              </button>
            </div>
            <div className="flex items-center justify-center">
              <span className="text-gray-400 px-4">أو</span>
            </div>
            <button 
              onClick={() => setIsScanning(!isScanning)}
              className="bg-gray-800 text-white px-6 py-2 rounded-xl hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"
            >
              <QrCode size={20} /> {isScanning ? 'إلغاء المسح' : 'مسح QR Code'}
            </button>
          </div>

          {isScanning && (
            <div className="mb-6 flex justify-center">
              <div id="reader" className="w-full max-w-sm overflow-hidden rounded-2xl border-2 border-gray-200"></div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="bg-gray-50 text-gray-600 border-b border-gray-100">
                  <th className="p-4 font-medium">اسم رب الأسرة</th>
                  <th className="p-4 font-medium">رقم الهوية</th>
                  <th className="p-4 font-medium">عدد الأفراد</th>
                  <th className="p-4 font-medium">تاريخ الاستلام</th>
                </tr>
              </thead>
              <tbody>
                {beneficiaries.map((b, i) => (
                  <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="p-4 font-bold text-gray-900">{b.headName}</td>
                    <td className="p-4 font-mono text-gray-600">{b.idNumber}</td>
                    <td className="p-4 text-gray-600">{b.memberCount}</td>
                    <td className="p-4 text-gray-500 text-sm">
                      {b.receivedAt?.toDate ? b.receivedAt.toDate().toLocaleString('ar-EG') : 'الآن'}
                    </td>
                  </tr>
                ))}
                {beneficiaries.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-500">لا يوجد مستفيدين مسجلين بعد</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">إدارة المشاريع 📦</h1>
          <p className="text-sm text-gray-500">متابعة وتوزيع المشاريع والمساعدات الإنسانية</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 shadow-md"
        >
          {isAdding ? 'إلغاء' : <><Plus size={20} /> إضافة مشروع</>}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center"><Package size={24} /></div>
          <div><p className="text-sm text-gray-500">إجمالي المشاريع</p><p className="text-2xl font-bold">{stats.total}</p></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center"><Activity size={24} /></div>
          <div><p className="text-sm text-gray-500">مشاريع جارية</p><p className="text-2xl font-bold">{stats.active}</p></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center"><CheckCircle size={24} /></div>
          <div><p className="text-sm text-gray-500">مشاريع مكتملة</p><p className="text-2xl font-bold">{stats.completed}</p></div>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 max-w-3xl">
          <h2 className="text-xl font-bold mb-6">إضافة مشروع جديد</h2>
          <form onSubmit={handleSubmit(handleAddProject)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسم المشروع</label>
                <input {...register('name', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نوع المساعدة</label>
                <select {...register('type', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  {projectTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">وصف المشروع</label>
                <textarea {...register('description')} rows={3} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ البدء</label>
                <input type="date" {...register('startDate', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">العدد المستهدف</label>
                <input type="number" {...register('targetBeneficiaries', { required: true, min: 1 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">حالة المشروع</label>
                <select {...register('status', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="جاري">جاري</option>
                  <option value="مكتمل">مكتمل</option>
                  <option value="معلق">معلق</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button type="submit" className="bg-blue-600 text-white px-8 py-2 rounded-xl font-bold hover:bg-blue-700 transition-colors">حفظ المشروع</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map(project => (
          <div key={project.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedProject(project)}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-gray-900">{project.name}</h3>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                project.status === 'جاري' ? 'bg-green-100 text-green-700' :
                project.status === 'مكتمل' ? 'bg-purple-100 text-purple-700' :
                'bg-orange-100 text-orange-700'
              }`}>
                {project.status}
              </span>
            </div>
            <p className="text-gray-600 text-sm mb-4 line-clamp-2">{project.description}</p>
            <div className="space-y-2 text-sm text-gray-500">
              <div className="flex items-center gap-2"><Package size={16} /> <span>{project.type}</span></div>
              <div className="flex items-center gap-2"><Calendar size={16} /> <span>{project.startDate}</span></div>
              <div className="flex items-center gap-2"><Users size={16} /> <span>المستهدف: {project.targetBeneficiaries}</span></div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-50 flex justify-end">
              <span className="text-blue-600 text-sm font-medium flex items-center gap-1">عرض المستفيدين <ArrowRight size={16} className="rotate-180" /></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
