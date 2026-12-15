panel(None,'mark.jpg',4,4,.65).rotation_euler.y=.38
panel(None,None,1,1,.3,(-3,0,0),'#22c0fe')
mesh('Licht',[(2,-1,0),(4,-1,0),(4,1,0),(2,1,0)],[(0,1,2,3)],'#ff0000',None,colors=[(1,0,0),(0,1,0),(0,0,1),(1,1,1)])
paint();view()
still(1)
