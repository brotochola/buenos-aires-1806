import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,p):
        b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=bytearray(b[28+n:])
    def acc(s,i,norm=True):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or t().itemsize*c
        r=np.ndarray((a['count'],c),t,bytes(s.b[o:o+st*(a['count']-1)+t().itemsize*c]),0,(st,t().itemsize)).copy()
        if norm and a.get('normalized'): r=np.maximum(r/float(np.iinfo(t).max),-1)
        return r
    def pon(s,d,tipo,t=np.float32,target=None):
        d=np.ascontiguousarray(d,t);
        while len(s.b)%4: s.b.append(0)
        s.j['bufferViews'].append({'buffer':0,'byteOffset':len(s.b),'byteLength':d.nbytes,**({'target':target} if target else {})});s.b+=d.tobytes()
        a={'bufferView':len(s.j['bufferViews'])-1,'componentType':{np.float32:5126,np.uint8:5121,np.uint16:5123,np.uint32:5125}[t],'count':d.size//NC[tipo],'type':tipo}
        if tipo in('VEC3','SCALAR') and t==np.float32: e=d.reshape(-1,NC[tipo]);a['min']=e.min(0).tolist();a['max']=e.max(0).tolist()
        s.j['accessors'].append(a);return len(s.j['accessors'])-1
    def guarda(s,p):
        while len(s.b)%4: s.b.append(0)
        s.j['buffers']=[{'byteLength':len(s.b)}];q=json.dumps(s.j).encode();q+=b' '*(-len(q)%4)
        open(p,'wb').write(struct.pack('<III',0x46546C67,2,28+len(q)+len(s.b))+struct.pack('<II',len(q),0x4E4F534A)+q+struct.pack('<II',len(s.b),0x4E4942)+bytes(s.b))
def qm(q):
    x,y,z,w=np.moveaxis(np.asarray(q,float),-1,0);return np.moveaxis(np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]),(0,1),(-2,-1))
