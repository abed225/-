import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where, addDoc, updateDoc, doc, deleteDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useForm, useFieldArray } from 'react-hook-form';
import { QRCodeSVG } from 'qrcode.react';
import * as XLSX from 'xlsx';
import { 
  Users, Plus, Link as LinkIcon, FileSpreadsheet, Printer, 
  Search, CheckCircle, XCircle, Edit, ExternalLink, Copy, Phone, MessageCircle, Smartphone, ArrowUpDown, CreditCard, X
} from 'lucide-react';

export default function Families() {
  const [activeTab, setActiveTab] = useState('list');
  const [families, setFamilies] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('headName');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [settings, setSettings] = useState<any>({ publicLinkEnabled: false, publicLinkId: '' });
  const [selectedFamily, setSelectedFamily] = useState<any>(null);
  const [selectedCardFamily, setSelectedCardFamily] = useState<any>(null);

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: {
      infants: []
    }
  });

  const { fields: infantFields, append: appendInfant, remove: removeInfant } = useFieldArray({
    control,
    name: "infants"
  });

  useEffect(() => {
    // Listen to accepted families
    const qFamilies = query(collection(db, 'families'), where('status', '==', 'accepted'));
    const unsubFamilies = onSnapshot(qFamilies, (snapshot) => {
      setFamilies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Listen to pending requests
    const qRequests = query(collection(db, 'families'), where('status', '==', 'pending'));
    const unsubRequests = onSnapshot(qRequests, (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    // Listen to settings
    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) {
        setSettings(doc.data());
      }
    });

    return () => {
      unsubFamilies();
      unsubRequests();
      unsubSettings();
    };
  }, []);

  const handleAddFamily = async (data: any) => {
    try {
      await addDoc(collection(db, 'families'), {
        ...data,
        memberCount: Number(data.memberCount),
        males: Number(data.males),
        females: Number(data.females),
        childrenUnder5: Number(data.childrenUnder5 || 0),
        children6to17: Number(data.children6to17 || 0),
        adults18Plus: Number(data.adults18Plus || 0),
        pregnantWomen: Number(data.pregnantWomen || 0),
        breastfeedingWomen: Number(data.breastfeedingWomen || 0),
        childrenUnder2: Number(data.childrenUnder2 || 0),
        elderlyOver50: Number(data.elderlyOver50 || 0),
        chronicDiseases: Number(data.chronicDiseases || 0),
        injured: Number(data.injured || 0),
        infants: data.infants || [],
        status: 'accepted',
        createdAt: serverTimestamp(),
      });
      reset();
      setActiveTab('list');
      alert('تم إضافة العائلة بنجاح!');
    } catch (error) {
      console.error('Error adding family:', error);
      alert('حدث خطأ أثناء الإضافة');
    }
  };

  const handleAcceptRequest = async (id: string) => {
    try {
      await updateDoc(doc(db, 'families', id), {
        status: 'accepted',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error accepting request:', error);
    }
  };

  const handleRejectRequest = async (id: string) => {
    try {
      await updateDoc(doc(db, 'families', id), {
        status: 'rejected',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error rejecting request:', error);
    }
  };

  const togglePublicLink = async () => {
    const newEnabled = !settings.publicLinkEnabled;
    let newId = settings.publicLinkId;
    if (newEnabled && !newId) {
      newId = Math.random().toString(36).substring(2, 15);
    }
    try {
      await setDoc(doc(db, 'settings', 'global'), {
        publicLinkEnabled: newEnabled,
        publicLinkId: newId
      }, { merge: true });
    } catch (error) {
      console.error('Error updating settings:', error);
    }
  };

  const exportToExcel = () => {
    const exportData = families.map(f => ({
      'اسم رب الأسرة': f.headName || '',
      'رقم الهوية': f.idNumber || '',
      'تاريخ الميلاد': f.birthDate || '',
      'رقم الجوال 1': f.phone1 || '',
      'رقم الجوال 2': f.phone2 || '',
      'الحالة الاجتماعية': f.maritalStatus || '',
      'اسم الزوجة': f.wifeName || '',
      'رقم هوية الزوجة': f.wifeId || '',
      'عدد الأفراد': f.memberCount || 0,
      'الذكور': f.males || 0,
      'الإناث': f.females || 0,
      'أطفال أقل من 5 سنوات': f.childrenUnder5 || 0,
      'أطفال من 6 إلى 17': f.children6to17 || 0,
      'بالغين 18 فما فوق': f.adults18Plus || 0,
      'حوامل': f.pregnantWomen || 0,
      'مرضعات': f.breastfeedingWomen || 0,
      'أطفال أقل من سنتين': f.childrenUnder2 || 0,
      'كبار السن فوق 50': f.elderlyOver50 || 0,
      'أمراض مزمنة': f.chronicDiseases || 0,
      'مصابين': f.injured || 0,
      'المعيل': f.breadwinner || '',
      'المحافظة': f.governorate || '',
      'الموقع الأصلي': f.originalLocation || '',
      'الأطفال الرضع': f.infants ? f.infants.map((i: any) => `${i.name} (${i.age}) - حفاضات: ${i.diaperSize} - حليب: ${i.milkType}`).join(' | ') : '',
      'اسم المخيم الحالي': f.currentCamp || '',
      'رقم الخيمة': f.tentNumber || '',
      'نوع المأوى': f.shelterType || '',
      'اسم المندوب': f.campDelegate || '',
      'تاريخ التسجيل': f.createdAt?.toDate ? f.createdAt.toDate().toLocaleDateString('ar-EG') : '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "العائلات");
    XLSX.writeFile(wb, "بيانات_العائلات.xlsx");
  };

  const filteredFamilies = families.filter(f => 
    f.headName?.includes(searchTerm) || f.idNumber?.includes(searchTerm) || f.wifeName?.includes(searchTerm)
  ).sort((a, b) => {
    let aValue = a[sortBy];
    let bValue = b[sortBy];

    if (sortBy === 'createdAt') {
      aValue = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      bValue = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    } else {
      aValue = aValue || '';
      bValue = bValue || '';
    }

    if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const publicUrl = `${window.location.origin}/register/${settings.publicLinkId}`;

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">إدارة العائلات 👨‍👩‍👧‍👦</h1>
          <p className="text-sm text-gray-500">تسجيل ومتابعة بيانات العائلات النازحة</p>
        </div>
        
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
          <button 
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'list' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            القائمة
          </button>
          <button 
            onClick={() => setActiveTab('add')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'add' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            إضافة عائلة
          </button>
          <button 
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap relative ${activeTab === 'requests' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            طلبات التسجيل
            {requests.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                {requests.length}
              </span>
            )}
          </button>
          <button 
            onClick={() => setActiveTab('link')}
            className={`px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap ${activeTab === 'link' ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            الرابط العام
          </button>
        </div>
      </div>

      {activeTab === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="relative w-full md:w-96">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                placeholder="بحث بالاسم أو رقم الهوية أو اسم الزوجة..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-4 pr-10 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-700 min-w-[140px]"
              >
                <option value="headName">اسم رب الأسرة</option>
                <option value="idNumber">رقم الهوية</option>
                <option value="wifeName">اسم الزوجة</option>
                <option value="memberCount">عدد الأفراد (العمر)</option>
              </select>
              
              <button 
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 text-gray-700 transition-colors flex items-center justify-center"
                title={sortOrder === 'asc' ? 'تصاعدي' : 'تنازلي'}
              >
                <ArrowUpDown size={20} className={sortOrder === 'asc' ? 'transform rotate-180' : ''} />
              </button>

              <button onClick={exportToExcel} className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 rounded-xl font-medium transition-colors">
                <FileSpreadsheet size={20} />
                <span className="hidden md:inline">تصدير Excel</span>
              </button>
              <button onClick={() => window.print()} className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-gray-50 text-gray-700 hover:bg-gray-100 px-4 py-2 rounded-xl font-medium transition-colors">
                <Printer size={20} />
                <span className="hidden md:inline">طباعة</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFamilies.map(family => (
              <div id={`card-${family.id}`} key={family.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-blue-400 to-teal-400"></div>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{family.headName}</h3>
                    <p className="text-sm text-gray-500 font-mono mt-1">{family.idNumber}</p>
                    {family.birthDate && <p className="text-xs text-gray-400 mt-1">الميلاد: {family.birthDate}</p>}
                  </div>
                  <div className="bg-blue-50 p-2 rounded-lg">
                    <QRCodeSVG value={family.id} size={40} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm mb-4">
                  <div>
                    <span className="text-gray-500 block text-xs">عدد الأفراد</span>
                    <span className="font-semibold text-gray-900">{family.memberCount}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-xs">المخيم</span>
                    <span className="font-semibold text-gray-900">{family.currentCamp}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-xs">رقم الخيمة</span>
                    <span className="font-semibold text-gray-900">{family.tentNumber}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-xs">المندوب</span>
                    <span className="font-semibold text-gray-900">{family.campDelegate}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t border-gray-100 no-print">
                  <button onClick={() => setSelectedCardFamily(family)} className="flex-1 flex items-center justify-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-700 py-2 rounded-xl transition-colors">
                    <CreditCard size={16} />
                    <span className="text-xs font-medium">البطاقة</span>
                  </button>
                  <a href={`tel:${family.phone1}`} className="flex-1 flex items-center justify-center gap-2 bg-gray-50 hover:bg-green-50 text-gray-600 hover:text-green-600 py-2 rounded-xl transition-colors">
                    <Phone size={16} />
                    <span className="text-xs font-medium">اتصال</span>
                  </a>
                  <a href={`https://wa.me/${family.phone1}`} target="_blank" rel="noreferrer" className="flex-1 flex items-center justify-center gap-2 bg-gray-50 hover:bg-green-50 text-gray-600 hover:text-green-600 py-2 rounded-xl transition-colors">
                    <MessageCircle size={16} />
                    <span className="text-xs font-medium">واتساب</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'add' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 max-w-4xl mx-auto">
          <form onSubmit={handleSubmit(handleAddFamily)} className="space-y-8">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">1</span>
                معلومات رب الأسرة
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الاسم الكامل</label>
                  <input {...register('headName', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ الميلاد</label>
                  <input type="date" {...register('birthDate')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الهوية (9 أرقام)</label>
                  <input {...register('idNumber', { required: true, pattern: /^[0-9]{9}$/ })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الجوال 1</label>
                  <input {...register('phone1', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الجوال 2 (اختياري)</label>
                  <input {...register('phone2')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الحالة الاجتماعية</label>
                  <select {...register('maritalStatus')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="">اختر الحالة</option>
                    <option value="متزوج">متزوج</option>
                    <option value="أعزب">أعزب</option>
                    <option value="أرمل">أرمل</option>
                    <option value="مطلق">مطلق</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">اسم الزوجة</label>
                  <input {...register('wifeName')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم هوية الزوجة</label>
                  <input {...register('wifeId')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">2</span>
                معلومات العائلة
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">عدد الأفراد</label>
                  <input type="number" {...register('memberCount', { required: true, min: 1 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الذكور</label>
                  <input type="number" {...register('males', { required: true, min: 0 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الإناث</label>
                  <input type="number" {...register('females', { required: true, min: 0 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">أطفال &lt; 5 سنوات</label>
                  <input type="number" {...register('childrenUnder5', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">أطفال 6 - 17 سنة</label>
                  <input type="number" {...register('children6to17', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">بالغين 18 فما فوق</label>
                  <input type="number" {...register('adults18Plus', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">حوامل</label>
                  <input type="number" {...register('pregnantWomen', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">مرضعات</label>
                  <input type="number" {...register('breastfeedingWomen', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">أطفال &lt; 2 سنة</label>
                  <input type="number" {...register('childrenUnder2', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">كبار السن &gt; 50</label>
                  <input type="number" {...register('elderlyOver50', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">أمراض مزمنة</label>
                  <input type="number" {...register('chronicDiseases', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">مصابين</label>
                  <input type="number" {...register('injured', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المعيل</label>
                  <input {...register('breadwinner')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">3</span>
                  الأطفال أقل من 3 سنوات (الرضع)
                </h3>
                <button 
                  type="button" 
                  onClick={() => appendInfant({ name: '', age: '', diaperSize: '', milkType: '' })}
                  className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-100 flex items-center gap-2"
                >
                  <Plus size={16} /> إضافة طفل
                </button>
              </div>
              
              {infantFields.length === 0 ? (
                <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-6 text-center text-gray-500">
                  لا يوجد أطفال رضع مضافين. اضغط على "إضافة طفل" لإدخال بياناتهم.
                </div>
              ) : (
                <div className="space-y-4">
                  {infantFields.map((field, index) => (
                    <div key={field.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 relative">
                      <button 
                        type="button" 
                        onClick={() => removeInfant(index)}
                        className="absolute top-4 left-4 text-red-500 hover:bg-red-50 p-1 rounded-lg"
                      >
                        <X size={20} />
                      </button>
                      <h4 className="font-bold text-gray-700 mb-3">الطفل {index + 1}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">اسم الطفل</label>
                          <input {...register(`infants.${index}.name` as const, { required: true })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">العمر (بالشهور)</label>
                          <input {...register(`infants.${index}.age` as const, { required: true })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">مقاس الحفاضات</label>
                          <input {...register(`infants.${index}.diaperSize` as const)} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">رقم/نوع الحليب</label>
                          <input {...register(`infants.${index}.milkType` as const)} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">4</span>
                معلومات السكن
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المحافظة</label>
                  <select {...register('governorate')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="">اختر المحافظة</option>
                    <option value="شمال غزة">شمال غزة</option>
                    <option value="غزة">غزة</option>
                    <option value="الوسطى">الوسطى</option>
                    <option value="خانيونس">خانيونس</option>
                    <option value="رفح">رفح</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الموقع الأصلي</label>
                  <input {...register('originalLocation')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">اسم المخيم الحالي</label>
                  <input {...register('currentCamp', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الخيمة</label>
                  <input {...register('tentNumber')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">نوع المأوى</label>
                  <select {...register('shelterType')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="جاهزة">جاهزة</option>
                    <option value="صنع يدوي">صنع يدوي</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">اسم المندوب</label>
                  <input {...register('campDelegate')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-bold transition-colors shadow-lg shadow-blue-200 flex items-center gap-2">
                <Plus size={20} />
                <span>حفظ بيانات العائلة</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={40} className="text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">لا توجد طلبات جديدة</h3>
              <p className="text-gray-500">جميع طلبات التسجيل تمت مراجعتها</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {requests.map(req => (
                <div key={req.id} className="bg-white rounded-2xl p-6 shadow-sm border border-orange-200 relative">
                  <div className="absolute top-4 left-4 bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1 rounded-full">
                    قيد المراجعة
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{req.headName}</h3>
                  <p className="text-sm text-gray-500 font-mono mb-1">{req.idNumber}</p>
                  {req.birthDate && <p className="text-xs text-gray-400 mb-4">الميلاد: {req.birthDate}</p>}
                  
                  <div className="grid grid-cols-2 gap-4 text-sm mb-6 bg-gray-50 p-4 rounded-xl">
                    <div><span className="text-gray-500 block">الأفراد:</span> <span className="font-semibold">{req.memberCount}</span></div>
                    <div><span className="text-gray-500 block">المخيم:</span> <span className="font-semibold">{req.currentCamp}</span></div>
                    <div><span className="text-gray-500 block">الجوال:</span> <span className="font-semibold">{req.phone1}</span></div>
                    <div><span className="text-gray-500 block">تاريخ الطلب:</span> <span className="font-semibold">{req.createdAt?.toDate ? req.createdAt.toDate().toLocaleDateString('ar-EG') : 'الآن'}</span></div>
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => handleAcceptRequest(req.id)} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-xl font-medium transition-colors flex items-center justify-center gap-2">
                      <CheckCircle size={18} /> قبول
                    </button>
                    <button onClick={() => handleRejectRequest(req.id)} className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 py-2 rounded-xl font-medium transition-colors flex items-center justify-center gap-2">
                      <XCircle size={18} /> رفض
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'link' && (
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 max-w-2xl mx-auto text-center space-y-8">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-teal-100 rounded-full flex items-center justify-center mx-auto">
            <LinkIcon size={40} className="text-blue-600" />
          </div>
          
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">إدارة الرابط العام للتسجيل</h2>
            <p className="text-gray-500">يمكنك تفعيل رابط عام لمشاركته مع العائلات لتسجيل بياناتهم بأنفسهم</p>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl flex flex-col items-center gap-6">
            <label className="flex items-center cursor-pointer gap-4">
              <div className="relative">
                <input type="checkbox" className="sr-only" checked={settings.publicLinkEnabled} onChange={togglePublicLink} />
                <div className={`block w-14 h-8 rounded-full transition-colors ${settings.publicLinkEnabled ? 'bg-blue-500' : 'bg-gray-300'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${settings.publicLinkEnabled ? 'transform translate-x-6' : ''}`}></div>
              </div>
              <span className="font-bold text-lg text-gray-900">
                {settings.publicLinkEnabled ? 'الرابط مُفعل 🟢' : 'الرابط متوقف 🔴'}
              </span>
            </label>

            {settings.publicLinkEnabled && (
              <div className="w-full space-y-4">
                <div className="flex items-center gap-2 bg-white border border-gray-200 p-2 rounded-xl">
                  <input type="text" readOnly value={publicUrl} className="flex-1 bg-transparent px-2 outline-none text-left text-gray-600" dir="ltr" />
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(publicUrl);
                      alert('تم نسخ الرابط!');
                    }}
                    className="bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <Copy size={20} />
                  </button>
                  <a 
                    href={publicUrl} 
                    target="_blank" 
                    rel="noreferrer"
                    className="bg-gray-50 text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <ExternalLink size={20} />
                  </a>
                </div>
                <div className="flex justify-center">
                  <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm inline-block">
                    <QRCodeSVG value={publicUrl} size={150} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedCardFamily && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center no-print">
              <h2 className="text-xl font-bold text-gray-900">بطاقة استلام المساعدات</h2>
              <button onClick={() => setSelectedCardFamily(null)} className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div id="printable-family-card" className="p-6 bg-white relative">
              <div className="border-2 border-blue-600 rounded-2xl p-6 relative overflow-hidden bg-white">
                {/* Background decoration */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -z-10"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-teal-50 rounded-tr-full -z-10"></div>
                
                <div className="text-center mb-6 border-b border-gray-200 pb-4">
                  <h3 className="text-2xl font-bold text-blue-800">مخيم الحياة</h3>
                  <p className="text-sm text-gray-500 font-medium mt-1">بطاقة عائلة نازحة</p>
                </div>
                
                <div className="flex justify-between items-center gap-4">
                  <div className="space-y-4 flex-1">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">اسم رب الأسرة</p>
                      <p className="font-bold text-lg text-gray-900 leading-tight">{selectedCardFamily.headName}</p>
                    </div>
                    <div className="flex gap-6">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">عدد الأفراد</p>
                        <p className="font-bold text-gray-900 text-lg">{selectedCardFamily.memberCount}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">رقم الخيمة</p>
                        <p className="font-bold text-gray-900 text-lg">{selectedCardFamily.tentNumber || 'غير محدد'}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 shrink-0">
                    <QRCodeSVG value={selectedCardFamily.id} size={100} level="H" />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4 border-t border-gray-100 flex justify-end gap-3 no-print bg-gray-50">
              <button onClick={() => setSelectedCardFamily(null)} className="px-5 py-2.5 text-gray-600 hover:bg-gray-200 rounded-xl font-medium transition-colors">
                إغلاق
              </button>
              <button onClick={() => {
                const card = document.getElementById('printable-family-card');
                if (card) {
                  card.classList.add('print-card');
                  window.print();
                  card.classList.remove('print-card');
                }
              }} className="px-5 py-2.5 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-medium transition-colors flex items-center gap-2 shadow-sm">
                <Printer size={18} /> 
                <span>طباعة البطاقة</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
