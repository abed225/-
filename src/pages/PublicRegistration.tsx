import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useForm, useFieldArray } from 'react-hook-form';
import { CheckCircle, AlertCircle, Plus, Trash2 } from 'lucide-react';

export default function PublicRegistration() {
  const { linkId } = useParams();
  const [isValidLink, setIsValidLink] = useState<boolean | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { register, handleSubmit, control, formState: { errors } } = useForm({
    defaultValues: { infants: [] }
  });
  const { fields: infantFields, append: appendInfant, remove: removeInfant } = useFieldArray({
    control,
    name: "infants"
  });

  useEffect(() => {
    const checkLink = async () => {
      try {
        const settingsDoc = await getDoc(doc(db, 'settings', 'global'));
        if (settingsDoc.exists()) {
          const data = settingsDoc.data();
          if (data.publicLinkEnabled && data.publicLinkId === linkId) {
            setIsValidLink(true);
          } else {
            setIsValidLink(false);
          }
        } else {
          setIsValidLink(false);
        }
      } catch (error) {
        console.error('Error checking link:', error);
        setIsValidLink(false);
      }
    };
    checkLink();
  }, [linkId]);

  const onSubmit = async (data: any) => {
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
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setIsSubmitted(true);
    } catch (error) {
      console.error('Error submitting registration:', error);
      alert('حدث خطأ أثناء إرسال الطلب. يرجى المحاولة مرة أخرى.');
    }
  };

  if (isValidLink === null) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
  }

  if (!isValidLink) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4" dir="rtl">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-red-100 max-w-md w-full text-center space-y-4">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle size={40} className="text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">عذراً، الرابط غير صالح</h1>
          <p className="text-gray-500">هذا الرابط غير متاح حالياً أو تم إيقافه من قبل إدارة المخيم.</p>
        </div>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4" dir="rtl">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-green-100 max-w-md w-full text-center space-y-4">
          <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle size={40} className="text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">تم إرسال طلبك بنجاح</h1>
          <p className="text-gray-500">تم استلام بياناتك وسيتم مراجعتها من قبل إدارة المخيم في أقرب وقت.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8" dir="rtl">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-teal-500 p-8 text-white text-center">
          <h1 className="text-3xl font-bold mb-2">تسجيل عائلة جديدة</h1>
          <p className="text-blue-100">نظام إدارة مخيم الحياة</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Form fields identical to the add family form, but simplified for public */}
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">معلومات رب الأسرة</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الاسم الكامل *</label>
                  <input {...register('headName', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الهوية (9 أرقام) *</label>
                  <input {...register('idNumber', { required: true, pattern: /^[0-9]{9}$/ })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الجوال 1 *</label>
                  <input {...register('phone1', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الجوال 2 (اختياري)</label>
                  <input {...register('phone2')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الحالة الاجتماعية</label>
                  <select {...register('maritalStatus')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="متزوج">متزوج</option>
                    <option value="أعزب">أعزب</option>
                    <option value="أرمل">أرمل</option>
                    <option value="مطلق">مطلق</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">معلومات العائلة</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">عدد الأفراد *</label>
                  <input type="number" {...register('memberCount', { required: true, min: 1 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الذكور *</label>
                  <input type="number" {...register('males', { required: true, min: 0 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">الإناث *</label>
                  <input type="number" {...register('females', { required: true, min: 0 })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">أطفال &lt; 5 سنوات</label>
                  <input type="number" {...register('childrenUnder5', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">أطفال 6-17 سنة</label>
                  <input type="number" {...register('children6to17', { min: 0 })} defaultValue={0} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">بالغين +18</label>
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
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">معلومات السكن</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">المحافظة</label>
                  <select {...register('governorate', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none">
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">اسم المخيم الحالي *</label>
                  <input {...register('currentCamp', { required: true })} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">رقم الخيمة</label>
                  <input {...register('tentNumber')} className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-4 border-b pb-2">
                <h3 className="text-lg font-bold text-gray-900">
                  بيانات الأطفال أقل من 3 سنوات
                </h3>
                <button type="button" onClick={() => appendInfant({ name: '', age: '', diaperSize: '', milkType: '' })} className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-100 flex items-center gap-1">
                  <Plus size={16} /> إضافة طفل
                </button>
              </div>
              
              {infantFields.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">لا يوجد أطفال مسجلين. اضغط على "إضافة طفل" لإدخال البيانات.</p>
              ) : (
                <div className="space-y-4">
                  {infantFields.map((field, index) => (
                    <div key={field.id} className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-gray-50 p-4 rounded-xl relative border border-gray-100">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-gray-700 mb-1">اسم الطفل</label>
                        <input {...register(`infants.${index}.name` as const, { required: true })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" placeholder="الاسم الرباعي" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">العمر</label>
                        <input {...register(`infants.${index}.age` as const, { required: true })} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" placeholder="مثال: 6 شهور" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">مقاس الحفاضات</label>
                        <input {...register(`infants.${index}.diaperSize` as const)} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" placeholder="رقم المقاس" />
                      </div>
                      <div className="relative">
                        <label className="block text-xs font-medium text-gray-700 mb-1">رقم الحليب</label>
                        <input {...register(`infants.${index}.milkType` as const)} className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" placeholder="رقم الحليب" />
                        <button type="button" onClick={() => removeInfant(index)} className="absolute -top-2 -right-2 bg-red-100 text-red-600 p-1.5 rounded-full hover:bg-red-200 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-6">
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl font-bold text-lg transition-colors shadow-lg shadow-blue-200">
                إرسال طلب التسجيل
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
