import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForbiddenPage() {
  return (
    <section className="mx-auto max-w-2xl">
      <Card className="border-red-200 bg-red-50/80">
        <CardHeader>
          <CardTitle className="text-red-800">Forbidden</CardTitle>
          <CardDescription className="text-red-700">Your account does not have the required role.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}
