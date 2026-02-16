use anchor_lang::prelude::*;

declare_id!("4FCq7kLKddQibobNmNd2tmAvkWXRZYiSBwP3Wm8MaLbX");

#[program]
pub mod crud {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
