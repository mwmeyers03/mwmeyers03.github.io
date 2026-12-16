"""NumPy reproduction of the QPSK-Baseband-Transceiver-Sim default sweep.
https://github.com/mwmeyers03/QPSK-Baseband-Transceiver-Sim
The original transmitter uses seed 42. For a reproducible figure we also seed
the otherwise unseeded channel once with 2026. No extra Python dependencies.
Usage: python qpsk-reproduction.py
"""
import csv,math
import numpy as np
N=20_000
SPS=8
BETA=0.35
TAPS=101
def sweep():
    bits=np.random.default_rng(42).integers(0,2,N,dtype=int)
    symbols=((1-2*bits[1::2])+1j*(1-2*bits[::2]))/np.sqrt(2)
    impulses=np.zeros(len(symbols)*SPS,dtype=complex)
    impulses[::SPS]=symbols
    t=(np.arange(TAPS)-(TAPS-1)/2)/SPS
    r=np.zeros(TAPS)
    r[t==0]=1-BETA+4*BETA/np.pi
    a=t[t!=0]
    r[t!=0]=(np.sin(np.pi*a*(1-BETA))+4*BETA*a*np.cos(np.pi*a*(1+BETA)))/(np.pi*a*(1-(4*BETA*a)**2))
    r/=np.sqrt(SPS)
    r/=np.sqrt(np.sum(r**2))
    def filter_signal(z):
        return np.convolve(z.real,r)+1j*np.convolve(z.imag,r)
    tx=filter_signal(impulses)
    def decision_samples(wave):
        return filter_signal(wave)[TAPS-1::SPS][:len(symbols)]
    def decode(rx):
        return np.column_stack([rx.imag<0,rx.real<0]).ravel()
    assert np.array_equal(decode(decision_samples(tx)),bits)
    noise_generator=np.random.default_rng(2026)
    for db in range(11):
        linear=10**(db/10)
        noise=(noise_generator.standard_normal(len(tx))+1j*noise_generator.standard_normal(len(tx)))*np.sqrt(1/(4*linear))
        rx=decision_samples(tx+noise)
        bad=(decode(rx)!=bits)
        errors=int(bad.sum())
        yield (db,errors,N,errors/N,.5*math.erfc(math.sqrt(linear))),rx,bad.reshape(-1,2).any(axis=1)
if __name__=='__main__':
    with open('qpsk.csv','w',newline='') as f:
        rows=csv.writer(f)
        rows.writerow(['EbN0_dB','bit_errors','bits','measured_BER','theoretical_BER'])
        for row,rx,bad in sweep():
            rows.writerow(row)
            print(row)
