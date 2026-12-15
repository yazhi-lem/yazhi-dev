"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import YazhiCanvasLogin from '../YazhiCanvasLogin';

export function LoginPage() {
  const router = useRouter();

  return (
    <YazhiCanvasLogin
      onSignInSuccess={() => router.push('/console/workspaces')}
      onGoogleSuccess={() => router.push('/console/workspaces')}
      onForgotPassword={() => router.push('/console/forgot-password')}
      onCreateAccount={() => router.push('/console/verify-email')}
    />
  );
}
