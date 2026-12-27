'use client'

import { useState } from 'react'
import { CircleNotchIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authClient } from '@/lib/auth-client'
import {
  requestPasswordResetSchema,
  resetPasswordSchema,
  type RequestPasswordResetInput,
  type ResetPasswordInput,
} from '@/lib/auth-schema'

export function RequestPasswordResetForm() {
  const [sent, setSent] = useState(false)
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<RequestPasswordResetInput>({
    resolver: standardSchemaResolver(requestPasswordResetSchema),
  })

  const onSubmit = async (data: RequestPasswordResetInput) => {
    try {
      const result = await authClient.requestPasswordReset({
        email: data.email,
        redirectTo: '/reset-password',
      })

      if (result.error) {
        toast.error(
          result.error.message ||
            'Could not send the reset link. Try again in a moment.'
        )
        return
      }

      setSent(true)
    } catch {
      toast.error('Something went wrong. Please try again.')
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4 text-center" role="status">
        <p className="text-sm text-muted-foreground">
          If an account exists for that email, a password reset link is on its
          way.
        </p>
        <Button
          render={<Link href="/login" />}
          nativeButton={false}
          variant="outline"
        >
          Back to sign in
        </Button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, (errs) => {
        if (errs.email) setFocus('email')
      })}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="reset-email">Email</Label>
        <Input
          id="reset-email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          spellCheck={false}
          {...register('email')}
          aria-invalid={errors.email ? 'true' : 'false'}
          aria-describedby={errors.email ? 'reset-email-error' : undefined}
        />
        {errors.email && (
          <p
            id="reset-email-error"
            className="text-xs text-destructive"
            role="alert"
          >
            {errors.email.message}
          </p>
        )}
      </div>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting && (
          <CircleNotchIcon
            weight="bold"
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        Send reset link
      </Button>
    </form>
  )
}

export function ResetPasswordForm({
  token,
  invalid,
}: {
  token?: string
  invalid?: boolean
}) {
  const [complete, setComplete] = useState(false)
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: standardSchemaResolver(resetPasswordSchema),
  })

  const onSubmit = async (data: ResetPasswordInput) => {
    if (!token) return

    try {
      const result = await authClient.resetPassword({
        newPassword: data.password,
        token,
      })

      if (result.error) {
        toast.error(
          result.error.message ||
            'Could not reset your password. Request a new link and try again.'
        )
        return
      }

      setComplete(true)
    } catch {
      toast.error('Something went wrong. Please try again.')
    }
  }

  if (complete) {
    return (
      <div className="flex flex-col gap-4 text-center" role="status">
        <p className="text-sm text-muted-foreground">
          Your password has been updated. You can now sign in.
        </p>
        <Button render={<Link href="/login" />} nativeButton={false}>
          Sign in
        </Button>
      </div>
    )
  }

  if (!token || invalid) {
    return (
      <div className="flex flex-col gap-4 text-center" role="alert">
        <p className="text-sm text-muted-foreground">
          This password reset link is invalid or has expired.
        </p>
        <Button
          render={<Link href="/forgot-password" />}
          nativeButton={false}
          variant="outline"
        >
          Request a new link
        </Button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, (errs) => {
        const first = (['password', 'confirmPassword'] as const).find(
          (k) => errs[k]
        )
        if (first) setFocus(first)
      })}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="reset-password">New password</Label>
        <Input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          {...register('password')}
          aria-invalid={errors.password ? 'true' : 'false'}
          aria-describedby={
            errors.password ? 'reset-password-error' : undefined
          }
        />
        {errors.password && (
          <p
            id="reset-password-error"
            className="text-xs text-destructive"
            role="alert"
          >
            {errors.password.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="reset-password-confirmation">Confirm password</Label>
        <Input
          id="reset-password-confirmation"
          type="password"
          autoComplete="new-password"
          {...register('confirmPassword')}
          aria-invalid={errors.confirmPassword ? 'true' : 'false'}
          aria-describedby={
            errors.confirmPassword
              ? 'reset-password-confirmation-error'
              : undefined
          }
        />
        {errors.confirmPassword && (
          <p
            id="reset-password-confirmation-error"
            className="text-xs text-destructive"
            role="alert"
          >
            {errors.confirmPassword.message}
          </p>
        )}
      </div>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting && (
          <CircleNotchIcon
            weight="bold"
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        Reset password
      </Button>
    </form>
  )
}
