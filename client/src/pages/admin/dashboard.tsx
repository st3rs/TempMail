import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Globe, Inbox, TrendingUp } from "lucide-react";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface DashboardStats {
  totalEmails: number;
  activeEmails: number;
  totalDomains: number;
  totalMessages: number;
}

export default function AdminDashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, isAdmin } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/admin/stats"],
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }

    if (!isLoading && !isAdmin) {
      toast({
        title: "Access Denied",
        description: "You do not have admin privileges.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, isAdmin, toast]);

  if (isLoading || !isAuthenticated || !isAdmin) {
    return null;
  }

  const statCards = [
    {
      title: "Total Emails Generated",
      value: stats?.totalEmails || 0,
      icon: Mail,
      color: "text-chart-1",
      testId: "text-stat-total-emails",
    },
    {
      title: "Active Email Addresses",
      value: stats?.activeEmails || 0,
      icon: Inbox,
      color: "text-chart-2",
      testId: "text-stat-active-emails",
    },
    {
      title: "Total Domains",
      value: stats?.totalDomains || 0,
      icon: Globe,
      color: "text-chart-3",
      testId: "text-stat-total-domains",
    },
    {
      title: "Messages Received",
      value: stats?.totalMessages || 0,
      icon: TrendingUp,
      color: "text-chart-4",
      testId: "text-stat-total-messages",
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-semibold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your temporary email system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between gap-4 flex-wrap space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold" data-testid={stat.testId}>
                  {stat.value.toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Use the sidebar navigation to manage domains and view email logs.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
