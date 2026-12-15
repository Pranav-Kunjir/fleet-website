import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { signOut } from "@/app/login/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * Shown to a signed-in member whose `user_id` is not in `public.admins`.
 * The dashboard children are never rendered — this replaces them entirely.
 */
export default function AdminAccessDenied({ email }: { email: string | null }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-16 text-foreground">
      <Card className="w-full max-w-[540px]">
        <CardHeader>
          <CardTitle className="text-xl font-bold tracking-[-0.01em]">
            Admin access only
          </CardTitle>
          <CardDescription>
            The dashboard is limited to members listed in the Fleet admin table.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <Alert variant="destructive">
            <ShieldAlert aria-hidden="true" />
            <AlertTitle>This account isn&apos;t an admin</AlertTitle>
            <AlertDescription>
              You&apos;re signed in as{" "}
              <span className="font-medium break-all">
                {email ?? "a member"}
              </span>
              , but this account is not on the admin list. If you think this is
              a mistake, contact the website creator to be added as an admin.
            </AlertDescription>
          </Alert>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="default" className="h-9 px-4 font-semibold">
              <Link href="/">Back to the site</Link>
            </Button>

            <form action={signOut}>
              <Button
                type="submit"
                variant="outline"
                className="h-9 px-4 font-semibold"
              >
                Sign out
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
