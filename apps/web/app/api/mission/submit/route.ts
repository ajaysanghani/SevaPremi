import { missionSubmissionSchema } from '@sevapremi/validators';
import { isCheckoutOpen, isFormOpen } from '@/lib/mission/config';
import { fail, json, readRequest, upstreamFailure } from '@/lib/mission/http';
import type { SubmitResponse } from '@/lib/mission/kit';
import { createMission } from '@/lib/mission/notion';
import { createToken } from '@/lib/mission/token';

/** Saves a mission and returns a token that lets this visitor pay for the kit. */
export async function POST(request: Request) {
  if (!isFormOpen()) return fail('not_configured', 503);
  const read = await readRequest(request, 'submit', 8);
  if ('rejected' in read) return read.rejected;

  // `website` is a hidden field that people never see and bots fill in.
  if (read.body.website) return fail('invalid', 400);
  const parsed = missionSubmissionSchema.safeParse(read.body);
  if (!parsed.success) return fail('invalid', 400);

  try {
    const id = await createMission(parsed.data);
    const response: SubmitResponse = {
      token: createToken(id, 'checkout'),
      checkoutOpen: isCheckoutOpen(),
    };
    return json(response);
  } catch (error) {
    return upstreamFailure('submit', error);
  }
}
