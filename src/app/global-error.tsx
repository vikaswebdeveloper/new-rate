"use client";

// Last-resort boundary (replaces the root layout), so it is self-contained and uses plain inline-free markup.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center font-sans text-slate-800">
        <h1 className="text-3xl font-extrabold">Something went wrong / कुछ गड़बड़ हो गई</h1>
        <p className="mt-2 text-slate-500">Please try again. / कृपया दोबारा कोशिश करें।</p>
        <button onClick={reset} className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white">Try again</button>
      </body>
    </html>
  );
}
