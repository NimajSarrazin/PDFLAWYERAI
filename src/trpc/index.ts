import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import { router, publicProcedure, protectedProcedure } from './trpc';
import { TRPCError } from '@trpc/server';
import { db } from '@/db';
import { supabase, supabaseAdmin } from '@/lib/supabase';
import { getUserUsage, formatFileSize, getUserPlan } from '@/lib/subscription';
import {
  getDocumentChatHistory,
  getDocumentChatUsageForUser,
} from '@/lib/document-chat';

export const appRouter = router({
  authCallback: publicProcedure.query(async () => {
    const { getUser } = await getKindeServerSession();
    const user = await getUser();

    if (!user || !user.id || !user.email)
      throw new TRPCError({ code: 'UNAUTHORIZED' });

    try {
      const dbUser = await db.user.findFirst({
        where: { id: user.id },
      });

      if (!dbUser) {
        await db.user.create({
          data: {
            id: user.id,
            email: user.email,
          },
        });
      }

      return { success: true };
    } catch (err) {
      console.error('[authCallback] Database error:', err);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message:
          process.env.NODE_ENV === 'development' && err instanceof Error
            ? `Database: ${err.message}`
            : 'Database error',
      });
    }
  }),

  getFiles: protectedProcedure.query(async ({ ctx }) => {
    const files = await db.file.findMany({
      where: { userId: ctx.userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return files;
  }),

  getUsage: protectedProcedure.query(async ({ ctx }) => {
    const usage = await getUserUsage(ctx.userId);
    return {
      planTier: usage.plan.tier,
      planName: usage.plan.name,
      maxFileSizeBytes: usage.plan.maxFileSizeBytes,
      maxFileSizeLabel: formatFileSize(usage.plan.maxFileSizeBytes),
      maxUploadsPerMonth: usage.plan.maxUploadsPerMonth,
      uploadsThisMonth: usage.uploadsThisMonth,
      uploadsRemaining: usage.uploadsRemaining,
      totalDocuments: usage.totalDocuments,
      canUpload: usage.canUpload,
    };
  }),

  getFile: protectedProcedure
    .input((v: unknown): { id: string } => {
      const parsed = v as { id?: string } | null | undefined;
      if (!parsed || typeof parsed.id !== 'string') throw new Error('id required');
      return { id: parsed.id };
    })
    .query(async ({ ctx, input }) => {
      const file = await db.file.findFirst({
        where: { id: input.id, userId: ctx.userId, deletedAt: null },
      });
      if (!file) throw new TRPCError({ code: 'NOT_FOUND' });
      let url = file.url;
      // If no public URL, create signed URL (private bucket)
      const storage = supabaseAdmin ?? supabase;
      if (storage && (!url || url === '')) {
        const { data } = await storage.storage.from('files').createSignedUrl(file.key, 3600);
        url = data?.signedUrl ?? '';
      }
      return { ...file, url };
    }),

  getFileProcessed: protectedProcedure
    .input((v: unknown): { id: string } => {
      const parsed = v as { id?: string } | null | undefined;
      if (!parsed || typeof parsed.id !== 'string') throw new Error('id required');
      return { id: parsed.id };
    })
    .query(async ({ ctx, input }) => {
      const file = await db.file.findFirst({
        where: { id: input.id, userId: ctx.userId, deletedAt: null },
        select: { id: true },
      });
      if (!file) throw new TRPCError({ code: 'NOT_FOUND' });
      const count = await db.pdfChunk.count({ where: { fileId: input.id } });
      return { processed: count > 0, chunksCount: count };
    }),

  getDocumentChatHistory: protectedProcedure
    .input((v: unknown): { fileId: string } => {
      const parsed = v as { fileId?: string } | null | undefined;
      if (!parsed || typeof parsed.fileId !== 'string') throw new Error('fileId required');
      return { fileId: parsed.fileId };
    })
    .query(async ({ ctx, input }) => {
      const file = await db.file.findFirst({
        where: { id: input.fileId, userId: ctx.userId, deletedAt: null },
        select: { id: true },
      });
      if (!file) throw new TRPCError({ code: 'NOT_FOUND' });

      try {
        const [messages, usage] = await Promise.all([
          getDocumentChatHistory(input.fileId, ctx.userId),
          getDocumentChatUsageForUser(input.fileId, ctx.userId),
        ]);
        return { messages, usage };
      } catch (err) {
        console.error('[getDocumentChatHistory]', err);
        const plan = await getUserPlan(ctx.userId);
        return {
          messages: [],
          usage: {
            questionsAsked: 0,
            questionsRemaining: plan.maxQuestionsPerDocument,
            maxQuestionsPerDocument: plan.maxQuestionsPerDocument,
            canAsk: true,
          },
        };
      }
    }),

  deleteFile: protectedProcedure
    .input((v: unknown): { id: string } => {
      const parsed = v as { id?: string } | null | undefined;
      if (!parsed || typeof parsed.id !== 'string') throw new Error('id required');
      return { id: parsed.id };
    })
    .mutation(async ({ ctx, input }) => {
      const file = await db.file.findFirst({
        where: { id: input.id, userId: ctx.userId, deletedAt: null },
      });
      if (!file) throw new TRPCError({ code: 'NOT_FOUND' });
      const storage = supabaseAdmin ?? supabase;
      if (storage) {
        await storage.storage.from('files').remove([file.key]);
      }
      await db.file.update({
        where: { id: input.id },
        data: { deletedAt: new Date() },
      });
      return { success: true, key: file.key };
    }),
});

export type AppRouter = typeof appRouter;
