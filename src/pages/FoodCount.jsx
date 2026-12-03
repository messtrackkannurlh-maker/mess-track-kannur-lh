import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { Users, Leaf, UtensilsCrossed, CalendarOff, Utensils } from 'lucide-react';

export default function FoodCount() {
    const { user } = useAuth();
    const [selectedDate, setSelectedDate] = useState(() => new Date().toLocaleDateString('en-CA'));
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [counts, setCounts] = useState({
        totalPresent: 0,
        vegMeals: 0,
        nonVegMeals: 0,
        onLeave: 0,
    });

    useEffect(() => {
        if (!user?.hostelId) return;

        let isCancelled = false;

        const fetchCounts = async () => {
            setLoading(true);
            setError('');

            try {
                const [studentsRes, leavesRes] = await Promise.all([
                    supabase
                        .from('students')
                        .select('mess_number, mess_type, mess_status')
                        .eq('hostel_id', user.hostelId),
                    supabase
                        .from('leaves')
                        .select('mess_number')
                        .eq('hostel_id', user.hostelId)
                        .eq('leave_date', selectedDate)
                        .eq('status', 'Approved'),
                ]);

                if (studentsRes.error) throw studentsRes.error;
                if (leavesRes.error) throw leavesRes.error;

                if (isCancelled) return;

                const onLeaveSet = new Set((leavesRes.data || []).map((l) => l.mess_number));
                const activeStudents = (studentsRes.data || []).filter(
                    (s) => (s.mess_status || 'Active') === 'Active'
                );
                const presentStudents = activeStudents.filter(
                    (s) => !onLeaveSet.has(s.mess_number)
                );

                const vegMeals = presentStudents.filter(
                    (s) => (s.mess_type || 'Veg') === 'Veg'
                ).length;
                const nonVegMeals = presentStudents.filter(
                    (s) => s.mess_type === 'Non-Veg'
                ).length;

                setCounts({
                    totalPresent: presentStudents.length,
                    vegMeals,
                    nonVegMeals,
                    onLeave: activeStudents.length - presentStudents.length,
                });
            } catch (err) {
                console.error('Error fetching daily food count:', err);
                if (!isCancelled) {
                    setError('Unable to load daily food count right now.');
                }
            } finally {
                if (!isCancelled) {
                    setLoading(false);
                }
            }
        };

        fetchCounts();

        return () => {
            isCancelled = true;
        };
    }, [user?.hostelId, selectedDate]);

    const cards = [
        {
            label: 'Total Present',
            value: counts.totalPresent,
            icon: Users,
            cardBg: 'bg-white border-gray-200',
            valueColor: 'text-gray-900',
            iconColor: 'text-gray-600',
        },
        {
            label: 'Veg Meals',
            value: counts.vegMeals,
            icon: Leaf,
            cardBg: 'bg-emerald-50/70 border-emerald-200',
            valueColor: 'text-emerald-700',
            iconColor: 'text-emerald-600',
        },
        {
            label: 'Non-Veg Meals',
            value: counts.nonVegMeals,
            icon: UtensilsCrossed,
            cardBg: 'bg-red-50/70 border-red-200',
            valueColor: 'text-red-700',
            iconColor: 'text-red-600',
        },
        {
            label: 'On Leave',
            value: counts.onLeave,
            icon: CalendarOff,
            cardBg: 'bg-amber-50/70 border-amber-200',
            valueColor: 'text-amber-700',
            iconColor: 'text-amber-600',
        },
    ];

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
                        <Utensils className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
                            Daily Food Count
                        </h1>
                        <p className="text-gray-500 mt-1 text-sm md:text-base">
                            Estimated food quantities based on active students present.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm self-start sm:self-auto">
                    <input
                        type="date"
                        aria-label="Select date for food count"
                        className="text-sm text-gray-700 outline-none bg-transparent"
                        value={selectedDate}
                        onChange={(e) => {
                            if (e.target.value) setSelectedDate(e.target.value);
                        }}
                    />
                </div>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Count Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {cards.map((card) => (
                    <Card key={card.label} className={`shadow-sm border ${card.cardBg}`}>
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">{card.label}</p>
                                {loading ? (
                                    <Skeleton className="h-9 w-16 mt-2" />
                                ) : (
                                    <h3 className={`text-3xl font-bold mt-1 ${card.valueColor}`}>
                                        {card.value}
                                    </h3>
                                )}
                            </div>
                            <card.icon className={`w-7 h-7 ${card.iconColor}`} />
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
