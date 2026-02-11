import { initTRPC } from '@trpc/server';
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server';
import { TRPCError } from '@trpc/server';

const t = initTRPC.create();

const isAuthed = t.middleware(async (opts) => {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user?.id) throw new TRPCError({ code: 'UNAUTHORIZED' });
  return opts.next({ ctx: { userId: user.id } });
});

export const router = t.router;
export const publicProcedure = t.procedure;
export const protectedProcedure = t.procedure.use(isAuthed);
