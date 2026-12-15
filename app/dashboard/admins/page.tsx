import type { Metadata } from "next";
import { getAdminDirectory, getAdminGate } from "@/app/lib/admin";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const instant = false;

export const metadata: Metadata = {
  title: "Admins",
};

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const ADD_ADMIN_SQL = `insert into public.admins (id, email)
select id, email
from auth.users
where email = 'someone@example.com'
on conflict (id) do nothing;`;

export default async function AdminsPage() {
  const gate = await getAdminGate();

  if (gate.status !== "admin") {
    return null;
  }

  const admins = await getAdminDirectory();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-black uppercase tracking-[-0.02em]">
          Admins
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everyone here can open this dashboard. Regular members cannot see it.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Admin directory
          </CardTitle>
          <CardDescription>
            Read-only. Rows are managed by hand in the Supabase SQL editor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Added</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={2}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No admins found. Add one with the snippet below.
                  </TableCell>
                </TableRow>
              ) : (
                admins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell className="font-medium">
                      <span className="flex flex-wrap items-center gap-2 break-all">
                        {admin.email}
                        {admin.id === gate.admin.id && (
                          <Badge variant="secondary" className="rounded-sm">
                            You
                          </Badge>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap text-muted-foreground">
                      {dateFormatter.format(new Date(admin.createdAt))}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Add an admin
          </CardTitle>
          <CardDescription>
            The person must have signed up at <code>/login</code> first. Run this
            in Supabase → SQL Editor, changing the email address.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto border border-border bg-muted/40 p-3 text-xs leading-relaxed">
            <code>{ADD_ADMIN_SQL}</code>
          </pre>
          <p className="mt-3 text-xs text-muted-foreground">
            Remove someone with{" "}
            <code className="text-foreground">
              delete from public.admins where email = &apos;…&apos;;
            </code>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
