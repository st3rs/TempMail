import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail } from "lucide-react";
import type { TempEmail } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface EmailLogWithDomain extends TempEmail {
  domainName: string;
  messageCount: number;
}

export default function AdminEmailLogs() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, isAdmin } = useAuth();

  const { data: emailLogs = [], isLoading: logsLoading } = useQuery<EmailLogWithDomain[]>({
    queryKey: ["/api/admin/email-logs"],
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

  const isExpired = (expiresAt: Date) => {
    return new Date(expiresAt) < new Date();
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-semibold mb-2">Email Logs</h1>
        <p className="text-muted-foreground">View all generated temporary email addresses</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generated Emails ({emailLogs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : emailLogs.length === 0 ? (
            <div className="text-center py-12">
              <Mail className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">No emails generated yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Email logs will appear here once users generate temporary addresses
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email Address</TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Messages</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {emailLogs.map((log) => (
                    <TableRow key={log.id} data-testid={`row-email-${log.id}`}>
                      <TableCell className="font-mono" data-testid={`text-email-${log.id}`}>
                        {log.email}
                      </TableCell>
                      <TableCell data-testid={`text-domain-${log.id}`}>
                        @{log.domainName}
                      </TableCell>
                      <TableCell data-testid={`text-messages-${log.id}`}>
                        {log.messageCount}
                      </TableCell>
                      <TableCell data-testid={`text-created-${log.id}`}>
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell data-testid={`text-expires-${log.id}`}>
                        {new Date(log.expiresAt).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={isExpired(log.expiresAt) ? "secondary" : "default"}
                          data-testid={`badge-status-${log.id}`}
                        >
                          {isExpired(log.expiresAt) ? "Expired" : "Active"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
