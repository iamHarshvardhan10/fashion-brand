import { Skeleton } from "@/components/ui/skeleton";

export default function ProductSkeleton() {
    return (
        <div aria-busy aria-label="Loading">
            <div className="px-4 pt-4 md:px-8">
                <Skeleton className="h-3 w-64 rounded-none" />
            </div>
            <div className="grid gap-8 px-4 py-6 md:px-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
                <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: 4 }, (_, i) => (
                        <Skeleton key={i} className="aspect-3/4 rounded-none" />
                    ))}
                </div>
                <div className="space-y-4">
                    <Skeleton className="h-10 w-3/4 rounded-none" />
                    <Skeleton className="h-3 w-24 rounded-none" />
                    <Skeleton className="h-7 w-40 rounded-none" />
                    <div className="flex gap-2 pt-4">
                        {Array.from({ length: 5 }, (_, i) => (
                            <Skeleton key={i} className="h-10 w-12 rounded-none" />
                        ))}
                    </div>
                    <Skeleton className="h-12 w-full rounded-none" />
                </div>
            </div>
        </div>
    );
}
