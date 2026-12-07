import { generateKeyPairSigner } from '@solana/kit';
import { expect, it } from 'vitest';

import { getBatchInstruction, getMintToInstruction, reviewBatchInstruction } from '../src';

it('reviews an actual batch using explicit limits and instruction discriminators', async () => {
    const [mint, token, authority] = await Promise.all([
        generateKeyPairSigner(),
        generateKeyPairSigner(),
        generateKeyPairSigner(),
    ]);
    const inner = getMintToInstruction({ mint: mint.address, token: token.address, mintAuthority: authority, amount: 1n });
    const batch = getBatchInstruction([inner]);
    const policy = {
        allowedDiscriminators: [inner.data[0]!],
        maxInstructions: 1,
        maxDataBytes: batch.data.length,
        maxAccounts: batch.accounts.length,
    };
    expect(reviewBatchInstruction(batch, policy).instructions).toHaveLength(1);
    expect(() => reviewBatchInstruction(batch, { ...policy, allowedDiscriminators: [] })).toThrow();
    expect(() => reviewBatchInstruction(batch, { ...policy, maxInstructions: 0 })).toThrow();
    expect(() => reviewBatchInstruction(batch, { ...policy, maxDataBytes: 0 })).toThrow();
    expect(() => reviewBatchInstruction({ ...batch, accounts: [] }, policy)).toThrow();
    expect(() => reviewBatchInstruction({ ...batch, accounts: [...batch.accounts, batch.accounts[0]!] }, {
        ...policy, maxAccounts: policy.maxAccounts + 1,
    })).toThrow();
    const wrongDiscriminator = Uint8Array.from(batch.data);
    wrongDiscriminator[0] = 0;
    expect(() => reviewBatchInstruction({ ...batch, data: wrongDiscriminator }, policy)).toThrow();
});
