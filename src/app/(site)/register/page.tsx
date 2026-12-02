import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create your student account" };

export default function RegisterPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col px-4 py-12 sm:px-6 md:py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Create your student account</h1>
      <p className="mt-2 text-[17px] text-ink-2">
        Sign up with your own email and password. IMASA administration checks your details before your ID can be
        used for check-in and hostel passes.
      </p>
      <RegisterForm />
    </div>
  );
}
